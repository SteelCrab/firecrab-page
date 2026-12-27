// The engine alone, with small scenes in an empty page.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { launch } from './browser.mjs';
const engine = buildSync({
  entryPoints: ['site/motion/engine.mjs'],
  bundle: true,
  format: 'iife',
  globalName: 'engine',
  write: false
}).outputFiles[0].text;
const looks = readFileSync('site/motion/engine.css', 'utf8');
let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

/** A page of 1000 × 600 with the stage #a below the window. */
async function open(t, inner, { css = '', top = 900, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 }, ...options });
  t.after(() => page.close());
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.setContent(`<!doctype html><style>
    body { margin: 0; font: 20px/30px monospace }
    #a { position: relative; margin: ${top}px 0 2000px; width: 400px; height: 200px }
    #a > * { position: absolute; margin: 0 }
    ${looks}
    ${css}
  </style><div class="stage"><div id="a">${inner}</div><button class="replay" hidden data-pause="Pause" data-play="Play" aria-label="Again">↻</button></div>`);
  await page.addScriptTag({ content: engine });
  return page;
}

/** Start one scene. The body of build is a function of m. */
const start = (page, build, options = {}) => page.evaluate(([body, extra]) => {
  engine.start([{ root: '#a', build: (0, eval)(`(${body})`), ...extra }]);
}, [String(build), options]);
const seek = (page, ms) => page.evaluate(ms => document.querySelector('#a').__scene.seek(ms), ms);
const state = page => page.evaluate(() => document.querySelector('#a').__scene.state);
const until = (page, wanted) => page.waitForFunction(s => document.querySelector('#a').__scene.state === s, wanted, { timeout: 3000 });
const style = (page, selector, ...names) => page.evaluate(([s, names]) => {
  const all = getComputedStyle(document.querySelector(s));
  return names.map(name => all[name]);
}, [selector, names]);
const box = (page, selector) => page.evaluate(s => {
  const { x, y, width, height } = document.querySelector(s).getBoundingClientRect();
  const stage = document.querySelector('#a').getBoundingClientRect();
  return [x - stage.x, y - stage.y, width, height].map(n => Math.round(n * 10) / 10);
}, selector);
/** The right edge of a letter in its element, as the clip path writes it. */
const edge = (page, selector, i) => page.evaluate(([s, i]) => {
  const range = document.createRange(), text = document.querySelector(s).firstChild;
  range.setStart(text, i);
  range.setEnd(text, i + 1);
  return Math.round((range.getBoundingClientRect().right - document.querySelector(s).getBoundingClientRect().left) * 10) / 10 + 'px';
}, [selector, i]);
const scroll = (page, y) => page.evaluate(y => scrollTo(0, y), y);
const near = (actual, expected, by = 1) => {
  assert.equal(actual.length, expected.length);
  actual.forEach((n, i) => assert.ok(Math.abs(n - expected[i]) <= by, `${actual} is not ${expected}`));
};

test('come brings a list one after the other to its own place', async t => {
  const p = await open(t, '<i id="x">x</i><i id="y" style="opacity:.5">y</i>');
  await start(p, m => { m.come(m.all('i'), { at: 100, x: -20, y: 10, scale: .9, dur: 400, stagger: 200 }); });
  await seek(p, 0);
  assert.deepEqual(await style(p, '#x', 'opacity', 'translate', 'scale'), ['0', '-20px 10px', '0.9']);
  await seek(p, 250);
  assert.ok((await style(p, '#x', 'opacity'))[0] > .5);
  assert.deepEqual(await style(p, '#y', 'opacity'), ['0']);
  await seek(p, 700);
  assert.deepEqual(await style(p, '#x', 'opacity', 'translate', 'scale'), ['1', 'none', 'none'], 'at its place nothing holds it');
  assert.deepEqual(await style(p, '#y', 'opacity'), ['0.5']);
  assert.equal(await p.evaluate(() => document.querySelector('#a').__scene.length), 700);
});
test('come and x start from the other side in a page from right to left', async t => {
  const p = await open(t, '<i id="x">x</i>', { css: 'body { direction: rtl }' });
  await start(p, m => { m.come('#x', { x: -20, y: 0 }); });
  await seek(p, 0);
  assert.deepEqual(await style(p, '#x', 'translate'), ['20px']);
});
test('several moves of one part follow each other, whatever the order they are written in', async t => {
  const p = await open(t, '<i id="x" class="way">x</i>');
  await start(p, m => {
    m.hide('#x', 1000);
    m.show('#x', 200);
    m.add('#x', [{ backgroundColor: 'red' }, {}], { at: 1200, dur: 100 });
  });
  const seen = [];
  for (const ms of [0, 199, 420, 999, 1220]) {
    await seek(p, ms);
    seen.push((await style(p, '#x', 'opacity'))[0]);
  }
  assert.deepEqual(seen, ['0', '0', '1', '1', '0']);
  await seek(p, 500);
  assert.deepEqual(await style(p, '#x', 'backgroundColor'), ['rgb(255, 0, 0)'], 'the first move of a property holds its start');
  await p.evaluate(() => document.querySelector('#a').__scene.finish());
  assert.deepEqual(await style(p, '#x', 'opacity', 'backgroundColor'), ['0', 'rgba(0, 0, 0, 0)']);
});
test('a move that names its end is held there, one without an end lets go', async t => {
  const p = await open(t, '<i id="x">x</i><i id="y">y</i>');
  await start(p, m => {
    m.add('#x', { translate: ['0 0', '40px 0'] }, { at: 100, dur: 100 });
    m.add('#x', { translate: ['40px 0', '10px 0'] }, { at: 400, dur: 100 });
    m.add('#y', [{ translate: '40px 0' }, {}], { at: 100, dur: 100 });
    m.show('#y', 600);
  });
  const seen = [];
  for (const ms of [0, 300, 550]) {
    await seek(p, ms);
    seen.push((await style(p, '#x', 'translate'))[0], (await style(p, '#y', 'translate'))[0]);
  }
  assert.deepEqual(seen, ['0px', '40px', '40px', 'none', '10px', 'none']);
});
test('a part goes away and comes back, and a move without a start begins where the part is', async t => {
  const p = await open(t, '<i id="x">x</i><i id="y">y</i><i id="z">z</i>');
  await start(p, m => {
    m.hide('#x', 100, 100);
    m.show('#x', 300, 100);
    const time = at => ({ at, dur: 100, ease: 'linear' });
    m.add('#y', [{}, { translate: '40px' }], time(0));
    m.add('#y', [{}, { translate: '80px' }], time(200));
    m.add('#y', [{ translate: '80px' }, {}], time(400));
    m.tap('#z', 900);
  });
  const seen = [];
  for (const ms of [50, 150, 250, 350, 450, 600]) {
    await seek(p, ms);
    seen.push((await style(p, '#y', 'translate'))[0]);
  }
  assert.deepEqual(seen, ['20px', '40px', '60px', '80px', '40px', '0px']);
  const there = [];
  for (const ms of [50, 250, 350, 600]) {
    await seek(p, ms);
    there.push(+(await style(p, '#x', 'opacity'))[0]);
  }
  assert.deepEqual([there[0], there[1], there[3]], [1, 0, 1]);
  assert.ok(there[2] > 0 && there[2] < 1);
});
test('a part of the way can be there from the first picture on', async t => {
  const p = await open(t, '<i id="x" class="way">x</i><i id="y">y</i>');
  assert.deepEqual(await style(p, '#x', 'opacity'), ['0']);
  await start(p, m => {
    m.show('#x', -1, 1);
    m.hide('#x', 200, 100);
    m.tap('#y', 300);
  });
  await until(p, 'ready');
  assert.deepEqual(await style(p, '#x', 'opacity'), ['1']);
  await seek(p, 320);
  assert.deepEqual(await style(p, '#x', 'opacity'), ['0']);
});
test('type shows whole letters, line by line, and takes the caret along', async t => {
  const p = await open(t, '<p id="x" style="width:72px">가bc defg</p><b id="c" style="left:80px;top:30px">|</b>');
  await start(p, m => { m.type('#x', { at: 100, per: 50, caret: '#c' }); });
  const clip = async () => (await style(p, '#x', 'clipPath'))[0];
  assert.equal(await p.evaluate(() => document.querySelector('#a').__scene.length), 100 + 50 * 7);
  await seek(p, 205);
  const right = await edge(p, '#x', 1);
  assert.ok((await clip()).includes(right), `${await clip()} ends at ${right}`);
  const first = await box(p, '#c');
  await seek(p, 305);
  const second = await box(p, '#c');
  assert.ok(second[1] - first[1] >= 29, 'the caret goes to the second line');
  assert.ok(second[0] < first[0]);
  await seek(p, 450);
  near((await box(p, '#c')).slice(0, 2), [80, 30]);
});
test('type writes Arabic from the right', async t => {
  const p = await open(t, '<p id="x">قاعدة</p>');
  await start(p, m => { m.type('#x', { per: 50 }); });
  await seek(p, 120);
  const [clip, width] = await style(p, '#x', 'clipPath', 'width');
  const xs = [...clip.matchAll(/(-?[\d.]+)px -?[\d.]+px/g)].map(match => +match[1]);
  const edge = xs.filter(x => x > 0 && x < parseFloat(width));
  assert.ok(edge.length && Math.min(...edge) > parseFloat(width) * .3, clip);
});
test('draw writes a line of an SVG, and a thin box along its longer side', async t => {
  const p = await open(t, `<svg id="s" width="100" height="20"><path id="l" d="M0 10H100" stroke="#000"/></svg>
    <b id="v" style="top:40px;width:2px;height:60px"></b><b id="h" style="top:110px;width:60px;height:2px"></b>`);
  await start(p, m => { m.draw(m.all('#l,#v,#h'), { at: 100, dur: 200 }); });
  await seek(p, 0);
  assert.ok(parseFloat((await style(p, '#l', 'strokeDashoffset'))[0]) >= 1);
  assert.deepEqual(await style(p, '#v', 'clipPath'), ['inset(-1px -1px 100%)']);
  assert.deepEqual(await style(p, '#h', 'clipPath'), ['inset(-1px 100% -1px -1px)']);
  await seek(p, 300);
  assert.deepEqual(await style(p, '#l', 'strokeDashoffset'), ['0px']);
  assert.deepEqual(await style(p, '#v', 'clipPath'), ['inset(-1px -1px calc(0% - 1px))']);
});
test('a tap is down after 90 ms and up again after 250 ms', async t => {
  const p = await open(t, '<i id="x">x</i>');
  await start(p, m => { m.come('#x', { scale: .9, dur: 300 }); m.tap('#x', 500); });
  const scale = [];
  for (const ms of [0, 500, 590, 750]) {
    await seek(p, ms);
    scale.push((await style(p, '#x', 'scale'))[0]);
  }
  assert.deepEqual(scale, ['0.9', '1', '0.96', 'none']);
});
for (const zoom of [1, .5]) test(`places are right with zoom ${zoom}`, async t => {
  const p = await open(t, `<i id="x" style="left:200px;top:60px;width:100px;height:40px"></i>
    <i id="y" style="left:20px;top:120px;width:20px;height:10px"></i><i id="w" class="way" style="width:10px;height:10px"></i>`, { css: `#a { zoom: ${zoom} }` });
  await start(p, m => {
    const [x, y] = m.centre('#x', .5, .6);
    window.centre = [x, y];
    window.presses = m.pointer([{ to: '#x', at: 100, dur: 400, tap: true }, { to: [20, 30], at: 800, dur: 200 }]);
    m.from('#x', '#y', { at: 1100, dur: 400 });
    m.along('#w', ['#y', [100, 100], '#x'], { at: 100, dur: 600 });
  });
  await seek(p, 500);
  near(await p.evaluate(() => window.centre), [250, 84]);
  assert.deepEqual(await p.evaluate(() => window.presses), [500, 1000]);
  // The tip of the arrow is at 3, 2.5 of its drawing.
  const [x, y] = await box(p, '.pointer');
  near([x / zoom + 3, y / zoom + 2.5], [250, 84], 1.5);
  await seek(p, 590);
  assert.deepEqual(await style(p, '#x', 'scale'), ['0.96']);
  await seek(p, 1100);
  near(await box(p, '#x'), [20, 120, 20, 10].map(n => n * zoom));
  await seek(p, 1500);
  near(await box(p, '#x'), [200, 60, 100, 40].map(n => n * zoom));
  await seek(p, 100);
  near((await box(p, '#w')).slice(0, 2), [25 * zoom, 120 * zoom]);
  await seek(p, 700);
  near((await box(p, '#w')).slice(0, 2), [245 * zoom, 75 * zoom]);
  await p.evaluate(() => document.querySelector('#a').__scene.finish());
  assert.equal(await p.locator('.pointer').count(), 0);
});
test('run draws by time, also when it is moved by hand, and ends in its last picture', async t => {
  const p = await open(t, '<i id="x"></i>');
  await start(p, m => { m.run(ms => { document.querySelector('#x').textContent = Math.round(ms); }, { at: 100, dur: 300 }); });
  const texts = [];
  for (const ms of [0, 250, 400]) {
    await seek(p, ms);
    texts.push(await p.textContent('#x'));
  }
  assert.deepEqual(texts, ['0', '150', '300']);
  await p.evaluate(() => {
    document.querySelector('#a').__scene.play();
    window.log = new Set();
    new MutationObserver(() => window.log.add(document.querySelector('#x').textContent)).observe(document.querySelector('#x'), { childList: true });
  });
  assert.equal(await state(p), 'running', 'from the end it starts again');
  await until(p, 'still');
  assert.equal(await p.textContent('#x'), '300');
  assert.ok(await p.evaluate(() => window.log.size) > 5);
});

/** Wait until the scene is prepared, then bring it into view. */
async function show(page) {
  await until(page, 'ready');
  await scroll(page, 700);
}
const short = m => { m.come('#x', { dur: 200 }); m.add('#x', { color: ['red', 'blue'] }, { at: 200, dur: 200 }); };
test('moved by hand it stays where it is, whatever comes into view', async t => {
  const p = await open(t, '<i id="x">x</i>');
  await start(p, short);
  await seek(p, 100);
  await scroll(p, 700);
  await p.waitForTimeout(100);
  assert.equal(await state(p), 'paused');
  await p.evaluate(() => document.querySelector('#a').__scene.finish());
  await scroll(p, 0);
  await p.waitForTimeout(100);
  assert.equal(await state(p), 'still');
  await p.evaluate(() => document.querySelector('#a').__scene.play());
  assert.equal(await state(p), 'running');
});
test('waits below the window in its first picture, starts at 45 percent, plays again only after it was out of view', async t => {
  const p = await open(t, '<i id="x">x</i>');
  await start(p, short);
  await until(p, 'ready');
  assert.deepEqual(await style(p, '#x', 'opacity'), ['0']);
  await scroll(p, 300 + 85);
  await p.waitForTimeout(100);
  assert.equal(await state(p), 'ready');
  await scroll(p, 300 + 95);
  await until(p, 'running');
  await until(p, 'still');
  assert.deepEqual(await style(p, '#x', 'opacity'), ['1']);
  await scroll(p, 1040);
  await scroll(p, 700);
  await p.waitForTimeout(100);
  assert.equal(await state(p), 'still', 'a part of it stayed in view');
  await scroll(p, 1110);
  await until(p, 'ready');
  await scroll(p, 700);
  await until(p, 'running');
});
test('far from the window nothing is prepared, a jump plays it all the same', async t => {
  const p = await open(t, '<i id="x">x</i>', { top: 3000 });
  await start(p, short);
  await p.waitForTimeout(100);
  assert.equal(await state(p), 'still');
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  await scroll(p, 2900);
  await until(p, 'running');
});
test('in view at the start: plays when it is whole and nobody scrolled, else it stays still', async t => {
  for (const [top, y, wanted] of [[100, 0, 'running'], [500, 0, 'still'], [100, 50, 'still']]) {
    const p = await open(t, '<i id="x">x</i>', { top });
    await scroll(p, y);
    await start(p, short);
    if (wanted === 'running') await until(p, wanted);
    else await p.waitForTimeout(100);
    assert.equal(await state(p), wanted, `${top} ${y}`);
  }
});
test('a hidden tab holds the scene, the round button plays it again', async t => {
  const p = await open(t, '<i id="x">x</i>');
  await start(p, short);
  await show(p);
  await until(p, 'running');
  const hide = hidden => p.evaluate(hidden => {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await hide(true);
  assert.equal(await state(p), 'paused');
  await p.waitForTimeout(500);
  assert.equal(await state(p), 'paused');
  await hide(false);
  assert.equal(await state(p), 'running');
  await until(p, 'still');
  assert.ok(await p.locator('.replay').isVisible());
  await p.click('.replay');
  await until(p, 'running');
  await until(p, 'still');
  assert.deepEqual(await style(p, '#a', 'opacity'), ['1']);
});
test('a scene with a pause: the round button says what it does', async t => {
  const p = await open(t, '<i id="x">x</i>');
  await start(p, short, { pausable: true });
  await show(p);
  const button = () => p.locator('.replay').evaluate(b => [b.dataset.state, b.getAttribute('aria-label')]);
  await until(p, 'running');
  assert.deepEqual(await button(), ['running', 'Pause']);
  await p.locator('.replay').evaluate(b => b.click());
  assert.deepEqual(await button(), ['paused', 'Play']);
  const place = await style(p, '#x', 'opacity');
  await p.waitForTimeout(100);
  assert.deepEqual(await style(p, '#x', 'opacity'), place);
  await p.locator('.replay').evaluate(b => b.click());
  assert.deepEqual(await button(), ['running', 'Pause']);
  await until(p, 'still');
  assert.deepEqual(await button(), ['still', 'Again']);
});
test('reduced motion, a new width and printing go to the last picture at once', async t => {
  for (const change of [
    p => p.emulateMedia({ reducedMotion: 'reduce' }),
    p => p.setViewportSize({ width: 700, height: 600 }),
    p => p.evaluate(() => dispatchEvent(new Event('beforeprint')))
  ]) {
    const p = await open(t, '<i id="x">x</i>');
    await start(p, m => { m.come('#x', { dur: 4000 }); });
    await show(p);
    await until(p, 'running');
    await change(p);
    await until(p, 'still');
    assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  }
});
test('a new width measures a waiting scene again, a new height leaves it alone', async t => {
  const p = await open(t, '<i id="x" style="right:0;width:50%">x</i>', { css: '#a { width: 40vw }' });
  await start(p, m => { window.built = (window.built || 0) + 1; m.come('#x'); });
  await until(p, 'ready');
  await p.setViewportSize({ width: 1000, height: 620 });
  await p.waitForTimeout(100);
  assert.equal(await p.evaluate(() => window.built), 1);
  await p.setViewportSize({ width: 800, height: 620 });
  await p.waitForFunction(() => window.built === 2);
  assert.equal(await state(p), 'ready');
});
test('a font that comes late: the letters are measured again, and the scene goes on where it is', async t => {
  const p = await open(t, '<p id="x" style="font-family:Late,monospace">database</p>');
  await start(p, m => { m.type('#x', { per: 1000 }); });
  await until(p, 'ready');
  const load = (name, file) => p.evaluate(([name, font]) => new Promise(done => {
    document.fonts.addEventListener('loadingdone', () => requestAnimationFrame(done), { once: true });
    document.querySelector('#x').style.fontFamily = name + ',monospace';
    document.fonts.add(new FontFace(name, `url(data:font/woff2;base64,${font})`));
  }), [name, readFileSync(`site/fonts/${file}.woff2`, 'base64')]);
  const two = async () => {
    const [clip] = await style(p, '#x', 'clipPath'), right = await edge(p, '#x', 1);
    assert.ok(clip.includes(right), `${clip} ends at ${right}`);
  };
  await load('Late', 'Inter');
  assert.equal(await state(p), 'ready');
  await seek(p, 2100);
  await two();
  await p.evaluate(() => document.querySelector('#a').__scene.play());
  await load('Later', 'SpaceGrotesk');
  assert.equal(await state(p), 'running');
  const now = await p.evaluate(() => document.querySelector('#x').getAnimations()[0].currentTime);
  assert.ok(now > 2100 && now < 3000, `goes on at ${now}`);
  await two();
});
test('with reduced motion from the start nothing is prepared', async t => {
  const p = await open(t, '<i id="x">x</i>', { reducedMotion: 'reduce' });
  await start(p, short);
  await scroll(p, 700);
  await p.waitForTimeout(100);
  assert.equal(await state(p), 'still');
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.waitForTimeout(100);
  assert.equal(await state(p), 'still', 'what is in view stays');
  await scroll(p, 0);
  await until(p, 'ready');
});
test('a mistake in one scene leaves its picture still and the others alone', async t => {
  const p = await open(t, '<i id="x">x</i><i id="y">y</i>');
  await p.evaluate(() => engine.start([
    { root: '#x', build(m) { m.come('.nothing'); } },
    { root: '#gone', build() {} },
    [{ root: '#a', build(m) { m.come('#y'); } }]
  ]));
  await until(p, 'ready');
  assert.equal(p.errors.length, 1);
  assert.match(p.errors[0], /#x.*\.nothing/);
  assert.equal(await p.evaluate(() => document.querySelector('#x').__scene.state), 'still');
});
test('a scene that has to load something is prepared when it is there, and starts when it is in view by then', async t => {
  for (const early of [true, false]) {
    const p = await open(t, '<i id="x">x</i>', { top: 3000 });
    await p.evaluate(() => {
      window.asked = 0;
      engine.start([{
        root: '#a',
        load: () => new Promise((done, fail) => {
          window.asked++;
          window.bring = () => done(window.word = 'there');
          window.lose = fail;
        }),
        build(m) { if (window.word) m.come('#x', { dur: 200 }); else throw Error('too early'); }
      }]);
    });
    await p.waitForTimeout(100);
    assert.equal(await p.evaluate(() => window.asked), 0, 'far away nothing is loaded');
    await scroll(p, 2000);
    await p.waitForFunction(() => window.asked === 1);
    if (!early) await scroll(p, 2900);
    await p.waitForTimeout(100);
    assert.equal(await state(p), 'still');
    await p.evaluate(() => window.bring());
    await until(p, early ? 'ready' : 'running');
    assert.deepEqual(p.errors, []);
  }
});
test('a scene whose load fails stays still and asks again the next time', async t => {
  const p = await open(t, '<i id="x">x</i>', { top: 3000 });
  await p.evaluate(() => {
    window.asked = 0;
    engine.start([{ root: '#a', load: async () => { if (++window.asked === 1) throw Error('offline'); }, build(m) { m.come('#x'); } }]);
  });
  await scroll(p, 2900);
  await p.waitForTimeout(100);
  assert.equal(await state(p), 'still');
  await scroll(p, 0);
  await p.waitForTimeout(50);
  await scroll(p, 2900);
  await until(p, 'running');
  assert.deepEqual([await p.evaluate(() => window.asked), p.errors], [2, []]);
});
test('scenes of one list start apart, and again under the mouse one by one', async t => {
  const p = await open(t, '<div style="left:0"><i id="x">x</i></div><div style="left:100px"><i id="y">y</i></div>');
  await p.evaluate(() => engine.start([['#x', '#y'].map(root => ({
    root, apart: 180, hover: true,
    build(m) { m.add(document.querySelector(root), { color: ['red', 'blue'] }, { dur: 300 }); }
  }))]));
  const starts = () => p.evaluate(() => document.getAnimations().filter(a => a.effect.target.id).map(a => [a.effect.target.id, Math.round(a.startTime)]));
  await p.waitForFunction(() => document.querySelector('#y').__scene.state === 'ready');
  await scroll(p, 700);
  await p.waitForFunction(() => document.querySelector('#x').__scene.state === 'running');
  const times = Object.fromEntries(await starts());
  assert.equal(times.y - times.x, 180);
  await p.waitForFunction(() => ['#x', '#y'].every(s => document.querySelector(s).__scene.state === 'still'));
  await p.mouse.move(105, 210);
  await p.waitForFunction(() => document.querySelector('#y').__scene.state === 'running');
  assert.equal(await p.evaluate(() => document.querySelector('#x').__scene.state), 'still');
});
test('words that are in view from the start stay', async t => {
  const p = await open(t, '');
  await p.evaluate(() => {
    document.body.insertAdjacentHTML('afterbegin', '<section class="film"><h2 id="h">Film</h2></section>');
    engine.start([]);
  });
  await p.waitForTimeout(100);
  assert.equal(await p.evaluate(() => document.querySelector('#h').__scene.state), 'still');
  await scroll(p, 2000);
  await p.waitForTimeout(50);
  await scroll(p, 0);
  await p.waitForTimeout(50);
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
});
test('the words of a section come once', async t => {
  const p = await open(t, '', { css: '.ch .wrap { height: 200px }' });
  await p.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<section class="ch" id="c1"><div class="wrap"><div><p class="n">01</p><h2>Head</h2><p class="t">Text</p><a class="go" href="#">Link</a></div></div></section><section class="sec"><h2 id="h">More</h2></section>');
    engine.start([]);
  });
  const opacity = () => p.evaluate(() => [...document.querySelectorAll('.ch .wrap div > *, #h')].map(e => getComputedStyle(e).opacity));
  assert.deepEqual(await opacity(), ['1', '1', '1', '1', '1'], 'far away nothing is hidden');
  await scroll(p, 2300);
  await p.waitForTimeout(100);
  assert.deepEqual(await opacity(), ['0', '0', '0', '0', '0']);
  await scroll(p, 2700);
  await p.waitForTimeout(150);
  const mid = (await opacity()).map(Number);
  assert.ok(mid[0] > mid[1] && mid[1] > mid[2], String(mid));
  await scroll(p, 3000);
  await p.waitForFunction(() => !document.getAnimations().length);
  assert.deepEqual(await opacity(), ['1', '1', '1', '1', '1']);
  await scroll(p, 0);
  await p.waitForTimeout(50);
  await scroll(p, 2300);
  await p.waitForTimeout(100);
  assert.deepEqual(await opacity(), ['1', '1', '1', '1', '1'], 'not again');
});
