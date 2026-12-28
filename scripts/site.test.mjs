import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliDecompressSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { merge } from './merge-docs-build.mjs';
import { locales, motion, render } from './site.mjs';
import { fromRelease, downloads, validate } from './release.mjs';
import languages from '../site/languages.json' with { type: 'json' };
const read = path => readFileSync(path, 'utf8');
const words = lang => JSON.parse(read('site/i18n/' + lang + '.json'));
const html = lang => read(lang === 'ko' ? 'dist/index.html' : `dist/${lang}/index.html`);
const size = path => statSync(path).size;
const shape = obj => typeof obj === 'string' ? 'string' : Object.fromEntries(Object.entries(obj).map(([key, v]) => [key, key === 'h1' ? shape(v[0]) : shape(v)]));
const preview = downloads({
  version: null
}, true);
const fixture = {
  css: '/test.css',
  js: '/test.js',
  motion: '/test-motion.js',
  sprite: '/test.svg'
};
test('language keys, usage, available links, metadata and byte budgets', () => {
  const expected = shape(words('ko'));
  for (const lang of locales()) {
    const dictionary = words(lang),
      used = new Set();
    assert.deepEqual(shape(dictionary), expected);
    const page = html(lang);
    const sceneURL = page.match(/data-scenes="([^"]+)"/)[1];
    const generated = render(lang, dictionary, locales(), {
      ...fixture,
      sceneURL
    }, preview, used);
    assert.doesNotMatch(generated, /undefined|{{\w+}}/);
    assert.doesNotMatch(page, /undefined|{{\w+}}/);
    assert.equal((page.match(/hreflang=/g) || []).length, locales().length + 1);
    assert.deepEqual([...used].sort(), Object.keys(dictionary).sort());
    assert.ok(Buffer.byteLength(page) <= 96000);
    for (const [name, ext, max] of [['site', 'css', 36000], ['site', 'js', 15000], ['motion', 'js', 24000]]) {
      const file = page.match(new RegExp('/app-assets/' + name + '[.][a-f0-9]{12}[.]' + ext))[0];
      assert.ok(size('dist' + file) <= max, `${file} is larger than ${max}`);
      if (ext === 'css') {
        // Four files for Latin and Hangul, which every page loads. The others carry a range and come only for the letters of their languages.
        const fonts = [...read('dist' + file).matchAll(/\/app-assets\/([\w-]+)\.[a-f0-9]{12}\.woff2?/g)];
        assert.equal(fonts.length, 10);
        const first = fonts.filter(([, name]) => !/-(ext|vi)$/.test(name));
        assert.equal(first.length, 4);
        assert.ok(first.reduce((n, [p]) => n + size('dist' + p), 0) <= 180000);
        assert.ok(fonts.filter(f => !first.includes(f)).every(([p]) => size('dist' + p) <= 60000));
      }
    }
    for (const [, ref] of page.matchAll(/(?:href|poster|src|data-scenes)="([^"]+)"/g)) {
      if (ref.startsWith('#')) assert.ok(page.includes('id="' + ref.slice(1) + '"'), ref);else if (ref.startsWith('/') || ref.startsWith('https://firecrab.dev/')) {
        const {
          pathname,
          hash
        } = new URL(ref, 'https://firecrab.dev');
        const file = 'dist' + pathname + (pathname.endsWith('/') ? 'index.html' : '');
        assert.ok(existsSync(file), file + ' missing. Run npm run build:preview first.');
        // A symbol that is not in the sprite leaves an empty place, and nothing else fails.
        if (hash && file.endsWith('.svg')) assert.ok(read(file).includes(`id="${hash.slice(1)}"`), `${lang}: ${ref} is not in ${file}`);
      }
    }
    for (const ext of ['webm', 'mp4']) assert.ok(size('dist/media/firecrab-main-' + (lang === 'ko' ? 'ko' : 'en') + '.' + ext) > 0);
  }
  for (let i = 1; i <= 9; i++) assert.ok(size(`site/art/${i}.mjs`) < 6000);
});
test('0.5.0 promises no shared folder, and the apps for Windows and Linux are a preview', () => {
  for (const lang of locales()) assert.equal(words(lang).shared, undefined, lang + ' still has the shared folder');
  const ko = words('ko'), en = words('en');
  assert.equal(ko.ch[6][0], '내 파일은 밖에 있습니다');
  assert.equal(en.ch[6][0], 'Your files stay outside');
  assert.deepEqual([ko.linux, ko.os[1][2]], ['Linux용 미리 보기', '미리 보기 내려받기']);
  assert.deepEqual([en.linux, en.os[1][2]], ['Linux preview', 'Download the preview']);
});
test('the scenes become one script, also while a file is missing or empty', () => {
  const page = {};
  runInNewContext(new TextDecoder().decode(motion('scripts/fixtures')), page);
  assert.deepEqual([...page.found], ['안녕하세요', undefined, undefined]);
});
test('18 languages plus x-default, RTL and English film fallback', () => {
  const ids = Object.keys(languages);
  assert.equal(ids.length, 18);
  const page = render('ar', words('en'), ids, {
    ...fixture,
    sceneURL: '/scene.json'
  }, preview);
  assert.equal((page.match(/hreflang=/g) || []).length, 19);
  assert.match(page, /hreflang="x-default" href="https:\/\/firecrab.dev\/en\/"/);
  assert.match(page, /lang="ar" dir="rtl"/);
  assert.match(page, /class="stage" dir="ltr"/);
  assert.match(page, /class="go" [^>]*>[^<]* ←</);
  assert.doesNotMatch(page, /class="go" [^>]*>[^<]*→/);
  assert.match(page, /firecrab-main-en-poster/);
  assert.deepEqual(locales().sort(), [...ids].sort(), 'every language has its words');
  const sitemap = read('dist/sitemap.xml');
  for (const id of ids) {
    assert.ok(page.includes(`hreflang="${id}"`));
    const own = html(id);
    assert.match(own, new RegExp(`<html lang="${id}" dir="${id === 'ar' ? 'rtl' : 'ltr'}">`));
    assert.ok(own.includes(`hreflang="${id}" href="https://firecrab.dev${id === 'ko' ? '/' : `/${id}/`}"`), id);
    assert.equal((own.match(/data-language=/g) || []).length, 2 * ids.length, id + ' lists all languages in the header and the footer');
    assert.ok(own.includes(`data-language="${id}" lang="${id}" href="${id === 'ko' ? '/' : `/${id}/`}" aria-current="page"`), id);
    assert.ok(sitemap.includes(`<loc>https://firecrab.dev${id === 'ko' ? '/' : `/${id}/`}</loc>`), id + ' in the sitemap');
  }
});
test('chapters and the list of documents lead to the documents of 0.5.0', () => {
  const ko = html('ko'), en = html('en');
  const chapters = page => [...page.matchAll(/<a class="go" href="([^"]+)"/g)].map(([, href]) => href);
  const documents = page => [...page.matchAll(/<ul class="docs"><li>.*?<\/ul>/gs)][0][0].match(/href="[^"]+"/g).map(h => h.slice(6, -1));
  const targets = ['/docs/start/#images', '/docs/sandbox/', '#install', '/docs/linux-apps/', '/docs/containers/', '/docs/ai/', '/docs/sandbox/#kept-apart', '/docs/screens/', '/docs/tutorials/three-tier-architecture/'];
  const list = ['/docs/start/', '/docs/commands/', '/docs/sandbox/', '/docs/known-limits/', '/blog/contributing/'];
  assert.deepEqual(chapters(ko), targets);
  assert.deepEqual(documents(ko), list);
  const english = href => href.startsWith('#') ? href : '/en' + href;
  assert.deepEqual(chapters(en), targets.map(english));
  assert.deepEqual(documents(en), list.map(english));
  for (const lang of Object.keys(languages).filter(id => id !== 'ko')) assert.deepEqual(chapters(html(lang)), targets.map(english), lang);
});
test('a missing Windows release file fails the build before writing output', () => {
  const names = ['arm64.dmg', 'amd64.deb', 'arm64.deb', 'x86_64.rpm', 'aarch64.rpm', 'x64.msi', 'install.sh'];
  const release = fromRelease({
    tag_name: 'v1',
    assets: names.map(name => ({
      name,
      size: 1,
      state: 'uploaded'
    }))
  });
  assert.equal(downloads(release).windows, 'https://github.com/SteelCrab/firecrab/releases/download/v1/x64.msi');
  release.assets = release.assets.filter(name => !name.endsWith('.msi'));
  assert.throws(() => validate(release), /missing windows.*x64.msi/);
  assert.throws(() => downloads(release, true), /missing windows/);
  assert.throws(() => downloads({
    version: null
  }), /release tag/);
});
test('docs cannot overwrite a main page at the root or under a locale', t => {
  const dir = mkdtempSync(join(tmpdir(), 'firecrab-merge-'));
  t.after(() => rmSync(dir, {
    recursive: true,
    force: true
  }));
  for (const path of ['dist', 'docs']) mkdirSync(join(dir, path, 'en'), {
    recursive: true
  });
  for (const path of ['dist/index.html', 'dist/en/index.html', 'docs/en/index.html']) writeFileSync(join(dir, path), 'test');
  const attempt = () => merge(join(dir, 'docs'), join(dir, 'dist'));
  assert.throws(attempt, /overwrite en\/index.html/);
  writeFileSync(join(dir, 'docs/index.html'), 'test');
  assert.throws(attempt, /overwrite index.html/);
});
test('sitemap, redirects, cache and script policy survive the docs merge', () => {
  const xml = read('dist/sitemap.xml'),
    headers = read('dist/_headers');
  for (const path of ['/', '/en/', '/ar/', '/th/', '/docs', '/en/blog', '/docs/start', '/en/docs/sandbox']) assert.ok(xml.includes('<loc>https://firecrab.dev' + path), path);
  assert.match(headers, /script-src 'self'/);
  // Cloudflare adds its visitor statistics script to every page.
  assert.match(headers, /script-src [^;]*https:\/\/static\.cloudflareinsights\.com[ ;]/);
  assert.doesNotMatch(headers, /script-src [^;]*'unsafe-inline'/);
  assert.match(headers, /immutable/);
  assert.match(read('dist/_redirects'), /^\/install.sh https:\/\/github.com\/SteelCrab\/firecrab\/releases\/latest\/download\/install.sh 302/m);
});

/** The letters a WOFF2 file can draw: its cmap, formats 4 and 12. */
function letters(path) {
  const data = readFileSync(path);
  let at = 48;
  const base128 = () => {
    let value = 0;
    for (;;) {
      const byte = data[at++];
      value = value * 128 + (byte & 127);
      if (!(byte & 128)) return value;
    }
  };
  const tables = [];
  for (let i = data.readUInt16BE(12); i--;) {
    const flags = data[at++], index = flags & 63, version = flags >> 6;
    if (index === 63) at += 4;
    const length = base128(), glyphs = index === 10 || index === 11;
    tables.push({ index, length: glyphs ? version === 0 ? base128() : length : version ? base128() : length });
  }
  const all = brotliDecompressSync(data.subarray(at, at + data.readUInt32BE(20)));
  let offset = 0;
  const { length } = tables.find(table => table.index === 0 || (offset += table.length, false));
  const cmap = all.subarray(offset, offset + length), found = new Set();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const table = cmap.subarray(cmap.readUInt32BE(8 + i * 8)), format = table.readUInt16BE(0);
    if (format === 4) {
      const n = table.readUInt16BE(6) / 2;
      for (let s = 0; s < n; s++) {
        const end = table.readUInt16BE(14 + s * 2), start = table.readUInt16BE(16 + n * 2 + s * 2);
        const delta = table.readInt16BE(16 + n * 4 + s * 2), rangeAt = 16 + n * 6 + s * 2, range = table.readUInt16BE(rangeAt);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          const glyph = range ? table.readUInt16BE(rangeAt + range + (c - start) * 2) : c + delta & 0xffff;
          if (glyph) found.add(c);
        }
      }
    } else if (format === 12) {
      for (let g = 0; g < table.readUInt32BE(12); g++) {
        for (let c = table.readUInt32BE(16 + g * 12); c <= table.readUInt32BE(20 + g * 12); c++) found.add(c);
      }
    }
  }
  return found;
}

test('the three fonts draw every Latin letter of the 18 languages themselves', () => {
  const faces = [...(read('site/common.css') + read('site/site.css')).matchAll(/@font-face\{font-family:"?([^;"]+)"?;[^}]*src:url\(\.\/fonts\/([\w-]+\.woff2)\)(?:;unicode-range:([^}]+))?\}/g)].map(([, family, file, range]) => ({
    family,
    cmap: letters('site/fonts/' + file),
    ranges: range ? range.split(',').map(r => r.slice(2).split('-').map(h => parseInt(h, 16))).map(([a, b = a]) => [a, b]) : [[0, 0x10ffff]]
  }));
  const text = [JSON.stringify(languages), ...locales().map(lang => read(`site/i18n/${lang}.json`))].join('');
  // Letters with marks of the Latin script: Vietnamese, Polish, Turkish and the others. Each one must be in a file of each face whose range holds it.
  const wanted = [...new Set(text.normalize('NFC'))].filter(c => /[\u00c0-\u024f\u1e00-\u1eff]/.test(c));
  assert.ok(wanted.includes('ệ') && wanted.includes('ł') && wanted.includes('ğ'));
  for (const family of ['Space Grotesk', 'Inter', 'JetBrains Mono']) {
    const own = faces.filter(face => face.family === family);
    assert.equal(own.length, 3, family);
    const missing = wanted.filter(c => !own.some(face => face.ranges.some(([a, b]) => c.codePointAt(0) >= a && c.codePointAt(0) <= b) && face.cmap.has(c.codePointAt(0))));
    assert.deepEqual(missing, [], family);
  }
});

test('what the page says of 0.5.0: the film is as long as its words say, and the facts of the code', () => {
  // The length of a film in seconds, from its mvhd box.
  const seconds = path => {
    const data = readFileSync(path), at = data.indexOf('mvhd') + 4, wide = data[at] === 1;
    const scale = data.readUInt32BE(at + (wide ? 20 : 12)), length = wide ? Number(data.readBigUInt64BE(at + 24)) : data.readUInt32BE(at + 16);
    return Math.round(length / scale);
  };
  for (const lang of locales()) {
    const film = seconds(`public/media/firecrab-main-${lang === 'ko' ? 'ko' : 'en'}.mp4`), { film: link, filmh } = words(lang);
    for (const line of [link, filmh]) assert.ok(line.includes(String(film % 60)), `${lang}: "${line}" and a film of ${film} s`);
  }
  const ko = words('ko'), en = words('en');
  // Schedules start and stop sandboxes. They do not back up.
  assert.doesNotMatch(ko.more[0][1], /백업/);
  assert.doesNotMatch(en.more[0][1], /back ?up/i);
  // install.sh lays out the service as well as the command.
  assert.match(ko.cli, /서비스/);
  assert.match(en.cli, /service/);
  // A new sandbox starts with 2 CPUs and 4 GB, the medium size of the app.
  assert.deepEqual([ko.cpus, en.cpus], ['2개', '2']);
  for (const lang of locales()) assert.match(words(lang).defaults, /4\s(GB|Go|ГБ)/, lang);
  // The app says 이번만 허용.
  assert.equal(ko.yes, '이번만 허용');
  // One page, one name: the list of documents calls the sandbox page as chapter 2 and the page itself do.
  for (const lang of locales()) assert.equal(words(lang).docs[2][0], words(lang).ch[1][2], lang);
});

test('Thai headings keep their short parts whole, and the language button keeps one line', () => {
  assert.ok(html('th').includes('<span class="nw">เทอร์มินัล</span>'));
  assert.ok(html('id').includes('<summary aria-label="') && /<summary[^>]*><span class="pre">Bahasa <\/span>Indonesia<\/summary>/.test(html('id')));
});
