// Every scene of the page against the rules of its design. A new scene is covered as soon as its file is there.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';
const files = readdirSync('site/motion').filter(file => file.endsWith('.mjs') && file !== 'engine.mjs');
const modules = await Promise.all(files.map(file => import('../site/motion/' + file)));
const roots = modules.flatMap(module => module.default ?? []).map(scene => scene.root);
// The scenes of a file that start one after the other: the engine starts each one the sum of "apart" of those before it later.
const rows = files.map((file, i) => [file, [modules[i].default ?? []].flat().filter(scene => scene.apart)]).filter(([, row]) => row.length > 1);
// Arabic too: the page goes from right to left, the stages stay from left to right.
const variants = ['ko', 'en', 'ar'].flatMap(lang => [1280, 360].map(width => [lang, width]));
const each = check => Promise.all(variants.map(([lang, width]) => check(lang, width, `${lang} ${width}`)));
const stills = new Map();
let browser, server, url, lab;
before(async () => {
  browser = await launch();
  ({ server, url } = await serve());
  lab = await browser.newPage();
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function open(lang, width, { prepare, until = 'load', ...options } = {}) {
  const page = await browser.newPage({ locale: lang, viewport: { width, height: 800 }, ...options });
  page.setDefaultTimeout(8000);
  page.errors = [];
  page.on('pageerror', error => page.errors.push(error.message));
  page.on('console', message => message.type() === 'error' && page.errors.push(message.text()));
  await prepare?.(page);
  await page.goto(url + (lang === 'ko' ? '/' : `/${lang}/`), { waitUntil: until });
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    await Promise.all([document.fonts.ready, ...[...document.querySelectorAll('body *')].map(root => root.__scene?.load?.())]);
    // The scenes look at the window for the first time before the page is scrolled: what is in view then stays still.
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  return page;
}

/** Call a function in the page with each part that has a scene: the pictures, and the words of the sections. */
const scenes = (page, call) => page.evaluate(call => [...document.querySelectorAll('body *')].filter(root => root.__scene).map(root => ({
  name: `${root.closest('[id]').id} ${root.className || root.localName}`,
  is: (0, eval)(`(${call})`)(root)
})), String(call));
const finish = page => scenes(page, root => root.__scene.finish());
const places = page => scenes(page, root => {
  const { x, y, width, height } = root.getBoundingClientRect();
  return [x + scrollX, y + scrollY, width, height];
});

/** The whole page from its top. The first screen is at its end, and two frames later all that has just changed is painted. */
async function picture(page) {
  await page.evaluate(() => {
    scrollTo(0, 0);
    for (const animation of document.querySelector('.hero').getAnimations({ subtree: true })) animation.finish();
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  return (await page.screenshot({ fullPage: true })).toString('base64');
}

/** The still pictures of a language and a width: what every way has to come to. */
function still(lang, width) {
  const key = lang + width;
  if (!stills.has(key)) stills.set(key, open(lang, width).then(async page => {
    await finish(page);
    const result = { all: await picture(page), places: await places(page) };
    await page.close();
    return result;
  }));
  return stills.get(key);
}

/** The places at which two pictures differ in more than a thousandth of the pixels. */
const differences = (a, b, places) => lab.evaluate(async ([images, places]) => {
  const [p, q] = await Promise.all(images.map(async data => {
    const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  }));
  if (p.width !== q.width || p.height !== q.height) return [`${p.width} × ${p.height} is not ${q.width} × ${q.height}`];
  return places.flatMap(({ name, is: [x, y, width, height] }) => {
    // Shadows and the pointer reach a little over the edge.
    const left = Math.max(0, Math.floor(x) - 16), right = Math.min(p.width, x + width + 16);
    const top = Math.max(0, Math.floor(y) - 16), bottom = Math.min(p.height, y + height + 16);
    let all = 0, other = 0, box = [Infinity, Infinity, 0, 0];
    for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
      const i = (y * p.width + x) * 4;
      all++;
      if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) < 25) continue;
      other++;
      box = [Math.min(box[0], x - left), Math.min(box[1], y - top), Math.max(box[2], x - left), Math.max(box[3], y - top)];
    }
    return other / all < .001 ? [] : `${name}: ${(100 * other / all).toFixed(2)} % of the pixels, between ${box.slice(0, 2)} and ${box.slice(2)}`;
  });
}, [[a, b], places]);

test('each scene file finds its place in the page', () => each(async (lang, width, name) => {
  const p = await open(lang, width);
  assert.deepEqual(await p.evaluate(roots => roots.filter(root => !document.querySelector(root)?.__scene), roots), [], name);
}));
test('each scene ends in time, and in its still picture', () => each(async (lang, width, name) => {
  const p = await open(lang, width);
  const slow = (await scenes(p, root => root.__scene.length)).filter(scene => !(scene.is <= 5000) && !scene.name.startsWith('c9'));
  assert.deepEqual(slow, [], name);
  // A row is one picture for the eye: it ends in time as a whole. The three systems to install: each below 3.3 s, all three below 5.0 s.
  for (const [file, row] of rows) {
    const lengths = await p.evaluate(roots => roots.map(root => document.querySelector(root).__scene.length), row.map(scene => scene.root));
    const end = Math.max(...lengths.map((length, i) => length + row.slice(0, i).reduce((wait, scene) => wait + scene.apart, 0)));
    assert.ok(end <= 5000, `${name}: the row of ${file} ends at ${end} ms`);
    if (file === 'install.mjs') assert.ok(end < 5000 && Math.max(...lengths) < 3300, `${name}: the systems take ${lengths} ms and end at ${end} ms`);
  }
  await scenes(p, root => root.__scene.seek(0));
  assert.equal(await p.evaluate(() => document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity).length), 0);
  // The browser draws a scaled or turned part from whole pixels, and with its fraction again when it lets go.
  assert.deepEqual(await scenes(p, root => root.getAnimations({ subtree: true }).filter(({ effect: { target }, effect }) => {
    const turns = effect.getTiming().duration >= 250 && effect.getKeyframes().some(frame => frame.scale || frame.rotate);
    return turns && target.matches('svg,:not(svg *)') && !target.closest('.way') && !/scale|rotate|transform/.test(getComputedStyle(target).willChange);
  }).map(({ effect }) => effect.target.className.baseVal ?? effect.target.className)).then(all => all.filter(scene => scene.is.length)), [],
  name + ': without "will-change: scale" (or rotate) in the CSS these parts jump by a pixel at their end');
  await scenes(p, root => root.__scene.seek(root.__scene.length));
  const last = await picture(p);
  assert.deepEqual(p.errors, [], name);
  const wanted = await still(lang, width);
  assert.deepEqual(await differences(last, wanted.all, wanted.places), [], name);
}));
test('with reduced motion nothing moves, and all pictures are the still ones', () => each(async (lang, width, name) => {
  const p = await open(lang, width, { reducedMotion: 'reduce' });
  const moving = await p.evaluate(async () => {
    const found = [];
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      scrollTo(0, y);
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      found.push(...document.getAnimations().filter(a => a.playState === 'running').map(a => a.effect.target.className + ' at ' + y));
    }
    return found;
  });
  assert.deepEqual(moving, [], name);
  assert.equal(await p.locator('.replay:visible').count(), 0);
  const wanted = await still(lang, width);
  assert.deepEqual(await differences(await picture(p), wanted.all, wanted.places), [], name);
}));
test('without the script of the scenes the page is complete', () => each(async (lang, width, name) => {
  const p = await open(lang, width, { prepare: page => page.route(/\/motion\.\w+\.js$/, route => route.abort()) });
  assert.deepEqual(p.errors.filter(text => !text.includes('ERR_FAILED')), [], name);
  assert.equal(await p.locator('.replay:visible').count(), 0, 'nothing to play again');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('body *')].filter(element => {
    const { opacity, visibility, display } = getComputedStyle(element);
    return (opacity === '0' || visibility === 'hidden') && display !== 'none' && !element.closest('.way,.replay,#result');
  }).map(element => element.className || element.localName)), [], name + ': hidden, but not a part of the way');
  const wanted = await still(lang, width);
  assert.deepEqual(await differences(await picture(p), wanted.all, wanted.places), [], name);
}));
test('a script of the scenes that never arrives holds nothing up', async () => {
  const p = await open('ko', 1280, { until: 'domcontentloaded', prepare: page => page.route(/\/motion\.\w+\.js$/, () => {}) });
  await p.click('[data-d=debian]');
  await p.waitForFunction(() => document.querySelector('#an').textContent === 'Linux');
  await p.close();
});
test('tiles pressed quickly, there and back: the last one stands, no logo is left on the way', () => each(async (lang, width, name) => {
  const p = await open(lang, width);
  const press = (...parts) => p.evaluate(async parts => {
    for (const part of parts) {
      document.querySelector(part).click();
      await new Promise(done => setTimeout(done, 90));
    }
  }, parts);
  const look = async done => {
    await p.waitForFunction(([done]) => document.querySelector('#an').textContent === 'Linux' === done && !document.querySelector('.fly'), [done]);
    return p.evaluate(() => ({
      name: document.querySelector('#os-name').textContent,
      logo: document.querySelector('#result .id use').getAttribute('href').split('#')[1],
      hidden: [...document.querySelectorAll('#w svg')].filter(svg => svg.style.visibility).length,
      focus: document.activeElement.id || document.activeElement.dataset.d
    }));
  };
  await press('[data-d=ubuntu]', '[data-d=fedora]', '[data-d=rocky]');
  assert.deepEqual(await look(true), { name: 'Rocky Linux 9', logo: 'rocky', hidden: 0, focus: 'bk' }, name);
  await press('#bk', '[data-d=debian]', '#bk', '[data-d=alpine]');
  assert.deepEqual(await look(true), { name: 'Alpine 3.24', logo: 'alpine', hidden: 0, focus: 'bk' }, name);
  await press('#bk');
  await p.waitForFunction(() => !document.querySelector('.fly') && getComputedStyle(document.querySelector('#result')).visibility === 'hidden');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.d), 'alpine');
  assert.deepEqual(p.errors, []);
}));

/** Every scene rests, and what can be seen of the page is not a first picture that waits.
 * Words start when a quarter of them is seen: a smaller edge of them may wait at the end of the page. */
const calm = page => page.waitForFunction(() => [...document.querySelectorAll('body *')].filter(root => root.__scene).every(root => {
  const { top, bottom, height } = root.getBoundingClientRect();
  return root.__scene.state === 'still' || root.__scene.state === 'ready' && Math.min(bottom, innerHeight) - Math.max(top, 0) < height / 4;
}));
test('scrolled in leaps to the end and back, no scene is stuck in the middle', () => each(async (lang, width, name) => {
  const p = await open(lang, width);
  const leap = by => p.evaluate(async by => {
    const end = document.documentElement.scrollHeight - innerHeight;
    do {
      scrollBy(0, by);
      await new Promise(requestAnimationFrame);
    } while (scrollY > 0 && scrollY < end - 1);
  }, by);
  await leap(900);
  await leap(-900);
  await calm(p);
  await leap(900);
  await calm(p);
  assert.deepEqual(p.errors, [], name);
}));
test('scrolled from top to bottom, each scene plays and nothing shifts', () => each(async (lang, width, name) => {
  const p = await open(lang, width);
  const { shifts, still } = await p.evaluate(async () => {
    const shifts = [], roots = [...document.querySelectorAll('body *')].filter(root => root.__scene && root.getBoundingClientRect().top > innerHeight);
    const played = new Set();
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) shifts.push([entry.value, ...entry.sources.map(source => source.node?.className)]);
    }).observe({ type: 'layout-shift' });
    let before;
    do {
      before = scrollY;
      scrollBy(0, 40);
      await new Promise(requestAnimationFrame);
      for (const root of roots) if (root.__scene.state === 'running') played.add(root);
    } while (scrollY > before);
    await new Promise(done => setTimeout(done, 300));
    return { shifts, still: roots.filter(root => !played.has(root)).map(root => root.closest('[id]').id + ' ' + root.className) };
  });
  assert.deepEqual(still, [], name + ' never played');
  assert.deepEqual(shifts, [], name);
  await calm(p);
}));
test('a width that changes during a scene leaves the right last picture', async () => {
  const p = await open('ko', 1280), wanted = await still('ko', 360);
  for (const root of roots) {
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.evaluate(root => {
      const stage = document.querySelector(root);
      stage.scrollIntoView({ block: 'center' });
      stage.__scene.play();
      return new Promise(done => setTimeout(done, 250));
    }, root);
    await p.setViewportSize({ width: 360, height: 800 });
    await p.waitForFunction(root => ['still', 'ready'].includes(document.querySelector(root).__scene.state), root);
    await finish(p);
    const name = await p.evaluate(root => document.querySelector(root).closest('[id]').id + ' ', root);
    assert.deepEqual(await differences(await picture(p), wanted.all, wanted.places.filter(place => place.name.startsWith(name))), []);
  }
  assert.deepEqual(p.errors, []);
});
