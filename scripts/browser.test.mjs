import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';
let browser, server, url;
const failures = [];
before(async () => {
  browser = await launch();
  ({
    server,
    url
  } = await serve());
});
after(async () => {
  await browser?.close();
  server?.close();
  assert.deepEqual(failures, []);
});

async function open(t, options = {}, path = '/') {
  const page = await browser.newPage({
    locale: 'ko',
    viewport: {
      width: 1280,
      height: 520
    },
    ...options
  });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => failures.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400) failures.push(r.url() + ' ' + r.status());
  });
  page.on('console', m => {
    if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) failures.push(m.text());
  });
  await page.route('**/*', route => {
    const request = route.request().url();
    if (request.startsWith(url + '/') || request.startsWith('data:')) return route.continue();
    failures.push(request);
    return route.abort();
  });
  if (path) await page.goto(url + path);
  return page;
}
test('Fedora, fast repeated choices, keyboard focus and one result', async t => {
  const p = await open(t);
  assert.equal(await p.locator('.pickb').count(), 8);
  assert.ok(await p.locator('#result').isHidden());
  await p.evaluate(() => {
    const log = [];
    new MutationObserver(() => {
      if (document.querySelector('#status').textContent) log.push(1);
    }).observe(document.querySelector('#status'), {
      childList: true
    });
    window.announcements = log;
    for (const id of ['ubuntu', 'alpine', 'fedora']) document.querySelector('[data-d=' + id + ']').click();
  });
  assert.equal(await p.locator('#result .tab').textContent(), 'dev');
  assert.equal(await p.locator('#os-name').textContent(), 'Fedora 44');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'bk');
  await p.waitForFunction(() => document.querySelector('#an').textContent === 'Linux');
  assert.equal(await p.locator('#ty').textContent(), 'uname -s');
  assert.equal(await p.evaluate(() => window.announcements.length), 1);
  assert.ok(await p.locator('#try.up .dot.on').count());
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.d), 'fedora');
  assert.equal(await p.locator('a.pickb').getAttribute('href'), '#c1');
});
test('no language is wider than the window, and its headline keeps to three lines', async t => {
  const ids = Object.keys(JSON.parse(readFileSync('site/languages.json', 'utf8')));
  assert.equal(ids.length, 18);
  const problems = [];
  await Promise.all(ids.map(async lang => {
    for (const width of [360, 735, 961, 1280]) {
      const p = await open(t, { locale: lang, reducedMotion: 'reduce', viewport: { width, height: 800 } }, lang === 'ko' ? '/' : `/${lang}/`);
      const found = await p.evaluate(async () => {
        await document.fonts.ready;
        const width = innerWidth, wrong = [];
        if (document.documentElement.scrollWidth !== width) wrong.push('page ' + document.documentElement.scrollWidth);
        const systems = [...document.querySelectorAll('.os')].map(card => Math.round(card.getBoundingClientRect().width));
        if (Math.max(...systems) - Math.min(...systems) > 1) wrong.push('systems ' + systems);
        const lines = [...document.querySelectorAll('h1 span')];
        if (lines.length > 3) wrong.push(lines.length + ' headline lines');
        for (const line of lines) {
          const range = document.createRange();
          range.selectNodeContents(line);
          const box = range.getBoundingClientRect();
          if (box.left < 0 || box.right > width) wrong.push('headline ' + line.textContent);
        }
        // The header keeps one line: the language button never breaks into two.
        if (document.querySelector('.fc-header').getBoundingClientRect().height > 60) wrong.push('header of two lines');
        if (document.querySelector('header details:not(.mobile) summary').getBoundingClientRect().height > 30) wrong.push('language button of two lines');
        const skip = document.querySelector('.skip');
        skip.focus();
        const box = skip.getBoundingClientRect();
        if (box.left < 0 || box.right > width || box.top < 0) wrong.push('skip link');
        return wrong;
      });
      await p.close();
      if (found.length) problems.push(`${lang} ${width}: ${found.join(', ')}`);
    }
  }));
  assert.deepEqual(problems, []);
});
test('the menu of languages shows all eighteen inside the window, without a hidden scroll', async t => {
  for (const [width, height] of [[360, 640], [1280, 900]]) {
    const p = await open(t, { reducedMotion: 'reduce', viewport: { width, height } }, '/en/');
    await p.click('header details:not(.mobile) summary');
    const menu = await p.evaluate(() => {
      const box = document.querySelector('header details:not(.mobile) .choices'), r = box.getBoundingClientRect();
      return { links: box.querySelectorAll('a').length, hidden: box.scrollHeight - box.clientHeight, left: r.left, right: r.right, bottom: r.bottom, width: innerWidth, height: innerHeight };
    });
    assert.equal(menu.links, 18);
    assert.equal(menu.hidden, 0, width + ': part of the list is behind a scroll');
    assert.ok(menu.left >= 0 && menu.right <= menu.width && menu.bottom <= menu.height, `${width}: ${JSON.stringify(menu)}`);
    // The languages of the footer are targets of 24 px at least.
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('footer nav a')].every(a => a.getBoundingClientRect().height >= 24)), width + ': small footer links');
    await p.close();
  }
});
test('the first screen does not move when the web fonts arrive', async t => {
  for (const lang of ['en', 'ko', 'de']) {
    const place = async fonts => {
      const p = await open(t, { reducedMotion: 'reduce', viewport: { width: 412, height: 860 } }, null);
      if (!fonts) await p.route('**/*.woff*', route => route.abort());
      await p.goto(url + (lang === 'ko' ? '/' : `/${lang}/`));
      // The place in the layout: the first screen also comes up by a transform, which is not what is measured here.
      const top = await p.evaluate(async () => {
        await document.fonts.ready;
        for (const animation of document.getAnimations()) animation.finish();
        return document.querySelector('#try').getBoundingClientRect().top;
      });
      await p.close();
      return top;
    };
    assert.equal(await place(true), await place(false), lang);
  }
});
test('chapter 6: the check of the chosen answer covers no letter, and the refused answer can be read', async t => {
  const L = hex => {
    const c = hex.match(/\d+(\.\d+)?/g).slice(0, 3).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  };
  for (const [lang, theme] of [['hi', 'light'], ['th', 'dark'], ['ko', 'light'], ['en', 'dark']]) {
    const p = await open(t, { reducedMotion: 'reduce', colorScheme: theme }, lang === 'ko' ? '/' : `/${lang}/`);
    const found = await p.evaluate(() => {
      const [yes, no] = document.querySelectorAll('#c6 .qu span'), check = yes.querySelector('b').getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(yes.firstChild);
      const text = range.getBoundingClientRect();
      const ground = getComputedStyle(document.querySelector('#c6 .win')).backgroundColor;
      return { overlap: Math.max(0, text.right - check.left) * Math.max(0, text.bottom - check.top), ink: getComputedStyle(no).color, ground, opacity: +getComputedStyle(no).opacity };
    });
    assert.equal(found.overlap, 0, lang);
    // What is seen of the pale word: its colour mixed with the ground by its opacity.
    const mix = found.ink.match(/\d+/g).slice(0, 3).map((v, i) => v * found.opacity + found.ground.match(/\d+/g)[i] * (1 - found.opacity));
    const [a, b] = [L(`rgb(${mix.join(',')})`), L(found.ground)].sort((x, y) => y - x);
    assert.ok((a + .05) / (b + .05) >= 4.5, `${lang} ${theme}: ${((a + .05) / (b + .05)).toFixed(2)}`);
    await p.close();
  }
});
test('a browser that cannot divide lengths makes the pictures small enough for a phone too', async t => {
  const p = await open(t, { viewport: { width: 360, height: 640 } }, null);
  await p.route('**/app-assets/site.*.css', async route => {
    const response = await route.fetch(), css = await response.text(), division = 'zoom:calc(100cqw/640px)';
    assert.ok(css.includes(division));
    await route.fulfill({ response, body: css.replace(division, '') });
  });
  await p.goto(url);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 360);
  assert.equal(await p.locator('#c4 .art').evaluate(art => art.getBoundingClientRect().width), 324);
});
test('language fallback, published Japanese and explicit Korean', async t => {
  const visit = async (locale, wanted) => {
    const p = await open(t, { locale }, null);
    await p.goto(url + '/?x=1#features').catch(e => {
      if (!e.message.includes('interrupted')) throw e;
    });
    await p.waitForURL(url + wanted + '?x=1#features');
    return p;
  };
  for (const [locale, wanted] of [['zh-TW', '/zh-Hant/'], ['pt-PT', '/pt-BR/'], ['sv-SE', '/en/']]) await visit(locale, wanted);
  const p = await visit('ja', '/ja/');
  assert.equal(await p.getAttribute('html', 'lang'), 'ja');
  await p.locator('footer a[lang=ko]').click();
  await p.waitForURL(url + '/');
  assert.equal(await p.evaluate(() => localStorage.getItem('firecrab-language')), 'ko');
  await p.reload();
  assert.equal(p.url(), url + '/');
});
test('saved theme is present at the first painted frame', async t => {
  const p = await open(t, {
    colorScheme: 'light'
  });
  await p.click('#theme');
  await p.addInitScript(() => requestAnimationFrame(() => {
    window.firstTheme = document.documentElement.dataset.theme;
  }));
  await p.reload();
  await p.waitForFunction(() => Object.hasOwn(window, 'firstTheme'));
  assert.equal(await p.evaluate(() => window.firstTheme), 'dark');
  assert.equal(await p.getAttribute('html', 'data-theme'), 'dark');
});
test('media starts only on screen, stops off screen and respects manual pause', async t => {
  const p = await open(t, {}, null);
  const media = [];
  p.on('request', r => {
    if (r.resourceType() === 'media') media.push(r.url());
  });
  await p.goto(url + '/');
  await p.waitForTimeout(200);
  assert.deepEqual(media, []);
  const scroll = selector => p.evaluate(s => document.querySelector(s).scrollIntoView({
    behavior: 'instant'
  }), selector);
  const film = p.waitForRequest(request => request.resourceType() === 'media');
  await scroll('#film');
  await p.waitForFunction(() => !document.querySelector('video').paused);
  assert.match((await film).url(), /firecrab-main-ko\.(webm|mp4)/);
  await scroll('#c1');
  await p.waitForFunction(() => document.querySelector('video').paused);
  await scroll('#film');
  await p.waitForFunction(() => !document.querySelector('video').paused);
  await p.locator('.hold').evaluate(el => el.click());
  await scroll('#c2');
  await p.waitForTimeout(120);
  await scroll('#film');
  await p.waitForTimeout(120);
  assert.equal(await p.locator('video').evaluate(v => v.paused), true);
});
test('chapters start at 45 percent, finish once and can be replayed', async t => {
  const p = await open(t);
  const state = wanted => p.waitForFunction(s => document.querySelector('#c1 .art').__scene.state === s, wanted);
  const move = px => p.evaluate(n => {
    const top = document.querySelector('#c1 .art').getBoundingClientRect().top + scrollY;
    scrollTo({
      top: top - innerHeight + n,
      behavior: 'instant'
    });
  }, px);
  // Below the window first: what is in view when the page opens stays still.
  await move(-50);
  await state('ready');
  await move(160);
  await p.waitForTimeout(120);
  await state('ready');
  await move(200);
  await state('running');
  await state('still');
  await p.locator('#c1 .replay').evaluate(el => el.click());
  await state('running');
  const network = p.locator('[data-scene=network]');
  const last = await network.innerHTML();
  await p.locator('#c9 .art').scrollIntoViewIfNeeded();
  await p.waitForFunction(last => document.querySelector('[data-scene=network]').innerHTML !== last, last);
  await p.click('label[for=volume]');
  await p.waitForFunction(() => document.querySelector('[data-scene=volume]').textContent.includes('dev'));
  await p.click('label[for=image]');
  assert.equal(await p.locator('[data-scene=image]').isVisible(), true);
});
for (const lang of ['ko', 'en']) for (const js of [false, true]) {
  test(lang + (js ? ' reduced motion' : ' without JavaScript') + ' keeps all static content', async t => {
    const p = await open(t, {
      locale: lang,
      javaScriptEnabled: js,
      reducedMotion: js ? 'reduce' : 'no-preference',
      viewport: {
        width: 360,
        height: 800
      }
    }, lang === 'ko' ? '/' : '/en/');
    assert.equal(await p.locator('.ch').count(), 9);
    assert.equal(await p.locator('.ch [role=img]:visible').count(), 9);
    assert.equal((await p.locator('.os a').count()) >= 3, true);
    assert.equal((await p.locator('footer [data-language]').count()) >= 2, true);
    assert.equal(await p.locator('#c1 .res').first().evaluate(e => getComputedStyle(e).opacity), '1');
    assert.equal(await p.locator('#c2 .bad').evaluate(e => getComputedStyle(e).opacity), '0');
    assert.equal(await p.locator('#c5 .store').evaluate(e => getComputedStyle(e).opacity), '1');
    assert.equal(await p.locator('#c6 .form').evaluate(e => getComputedStyle(e).opacity), '0');
    assert.match(await p.locator('[data-scene=network]').textContent(), /8080/);
    await p.locator('video').scrollIntoViewIfNeeded();
    assert.equal(await p.locator('video').getAttribute('src'), null);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 360);
    if (!js) assert.equal(await p.locator('#get').getAttribute('href'), '#install');
  });
}
test('the first address picks the language of a person and stays Korean for a search engine', async t => {
  const person = await open(t, { locale: 'en-US' });
  await person.waitForURL(url + '/en/');
  // A search engine reads this page as the Korean one, as its hreflang says.
  const crawler = await open(t, {
    locale: 'en-US',
    userAgent: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/140.0.0.0 Safari/537.36'
  });
  await crawler.waitForLoadState('networkidle');
  assert.equal(crawler.url(), url + '/');
});
for (const lang of ['ko', 'en']) {
  const path = lang === 'ko' ? '/' : '/en/';
  test(lang + ' shows the Mac download, or the Windows or Linux preview label, before activation', async t => {
    const label = {
      mac: lang === 'ko' ? 'macOS용 내려받기' : 'Download for macOS',
      windows: lang === 'ko' ? 'Windows용 미리 보기' : 'Windows preview',
      linux: lang === 'ko' ? 'Linux용 미리 보기' : 'Linux preview'
    };
    const p = await open(t, { locale: lang }, null);
    await p.addInitScript(() => {
      const platform = location.search.slice(1);
      const fallback = platform.endsWith('-ua');
      const value = fallback ? undefined : { platform, mobile: false };
      Object.defineProperty(navigator, 'userAgentData', { value });
      if (fallback) Object.defineProperty(navigator, 'userAgent', {
        value: platform === 'Mac-ua' ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X)' : 'Mozilla/5.0 (Windows NT 10.0; Win64)'
      });
    });
    for (const platform of ['Mac', 'macOS', 'Windows', 'Linux', 'Mac-ua', 'Windows-ua']) {
      await p.goto(url + path + '?' + platform);
      const button = p.locator('.cta a').first();
      const system = platform.startsWith('Windows') ? 'windows' : platform === 'Linux' ? 'linux' : 'mac';
      assert.ok(await button.isVisible());
      assert.equal(await button.innerText(), label[system]);
      // Without one file for Linux the button opens the list of packages.
      const packages = system === 'linux' && await p.locator('#packages').count();
      assert.equal(await button.getAttribute('href'), packages ? '#packages' : await p.getAttribute(`#${system} a`, 'href'));
    }
  });
  test(lang + ' keeps network names centred and only subnet addresses at 360', async t => {
    const p = await open(t, {
      locale: lang,
      reducedMotion: 'reduce',
      viewport: { width: 360, height: 800 }
    }, path);
    await p.evaluate(() => document.fonts.ready);
    const network = p.locator('[data-scene=network]');
    const names = lang === 'ko' ? ['인터넷', '이 컴퓨터'] : ['Internet', 'This computer'];
    const visible = network.locator('text:visible');
    assert.deepEqual(await visible.allTextContents(), [
      'sandbox', '172.31.240.0/24', 'lab', '172.31.10.0/24',
      ...names, 'dev', 'web-test', 'db', '8080 → web-test:80'
    ]);
    assert.equal(await p.locator('.segs label:visible').count(), 3);
    const problems = await network.evaluate(svg => {
      const errors = [];
      for (const label of svg.querySelectorAll('text')) {
        const matrix = label.getScreenCTM();
        if (label.hasAttribute('textLength') || Math.abs(matrix.a - matrix.d) > .001) {
          errors.push('squeezed ' + label.textContent);
        }
      }
      for (const card of svg.querySelectorAll('rect')) {
        const box = card.getBoundingClientRect();
        const label = card.nextElementSibling.nextElementSibling;
        const text = label.getBoundingClientRect();
        const dot = label.nextElementSibling;
        if (text.left < box.left || text.right > box.right || text.top < box.top || text.bottom > box.bottom) {
          errors.push('overflow ' + label.textContent);
        }
        if (Math.abs(text.top + text.bottom - box.top - box.bottom) >= 2) errors.push('off centre ' + label.textContent);
        if (dot.matches('circle') && dot.getBoundingClientRect().left - text.right < 3) errors.push('too close ' + label.textContent);
      }
      return errors;
    });
    assert.deepEqual(problems, []);
    await p.setViewportSize({ width: 1280, height: 800 });
    assert.equal(await network.locator('.address:visible').count(), 4);
  });
}
test('the first screen stands still while the rest of the page is on its way', async t => {
  const phone = { viewport: { width: 360, height: 800 } };
  for (const options of [{}, phone, { ...phone, userAgent: 'Android Mobile' }]) {
    const p = await open(t, options, null);
    let arrive;
    const rest = new Promise(done => arrive = done);
    await p.route(url + '/', route => route.fulfill({
      contentType: 'text/html',
      body: readFileSync('dist/index.html', 'utf8').replace('<section class="film"', '<script src="/rest.js"></script>$&')
    }));
    await p.route(url + '/rest.js', async route => {
      await rest;
      await route.fulfill({ contentType: 'text/javascript', body: '' });
    });
    await p.goto(url + '/', { waitUntil: 'commit' });
    await p.waitForSelector('#result', { state: 'attached' });
    const places = () => p.evaluate(async () => {
      await document.fonts.ready;
      return [...document.querySelectorAll('.top a,.top button,.top summary,.hero a,.hero p,#try')].map(e => [e.id || e.className || e.textContent, e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]);
    });
    const early = await places();
    assert.equal(await p.evaluate(() => document.readyState), 'loading');
    arrive();
    await p.waitForLoadState();
    assert.deepEqual(await places(), early);
  }
});
test('phone only offers other systems', async t => {
  const p = await open(t, {
    userAgent: 'Android Mobile',
    viewport: {
      width: 360,
      height: 800
    }
  });
  assert.ok(await p.locator('#get').isHidden());
  assert.equal(await p.locator('.cta a:visible').getAttribute('href'), '#install');
});
test('old documentation and blog URLs retain local navigation and theme', async t => {
  const p = await open(t, {}, null);
  await p.goto(url + '/en/docs/intro');
  assert.equal(p.url(), url + '/en/docs/');
  await p.waitForSelector('html[data-has-hydrated=true]');
  await p.click('.fc-header button[aria-label="Light, dark"]');
  await p.waitForSelector('html[data-theme=dark]');
  for (const path of ['/en/blog/', '/docs/known-limits/', '/blog/']) {
    await p.goto(url + path);
    assert.equal(await p.locator('.fc-header .brand').textContent(), 'Firecrab');
    assert.equal(await p.getAttribute('html', 'data-theme'), 'dark');
    assert.ok(await p.locator('.fc-footer a[lang=en]').count());
  }
});
