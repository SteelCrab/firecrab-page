import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSync, transformSync } from 'esbuild';
import { COL, crab, crabParts, icon, logo, sun } from '../site/draw.mjs';
import { label } from '../site/scene.mjs';
import languages from '../site/languages.json' with { type: 'json' };
import symbols from '../site/symbols.json' with { type: 'json' };
import { downloads } from './release.mjs';
const read = path => readFileSync(path, 'utf8');
const json = path => JSON.parse(read(path));
const domain = 'https://firecrab.dev';
const template = read('site/page.html');
const drawing = async name => (await import(`../site/art/${name}.mjs`)).default;
const art = await Promise.all([1, 2, 3, 4, 5, 6, 7, 8, 9].map(drawing));
const [more, install, footer] = await Promise.all(['more', 'install', 'footer'].map(drawing));
const scenes = ['network', 'volume', 'image'].map(key => label(json(`site/scenes/${key}.json`)));
const signs = read('site/scenes/signs.svg') + ['ubuntu', 'debian', 'fedora'].map(id => `<symbol id="film-${id}" viewBox="0 0 24 24"><path d="${symbols.logos[id]}"/></symbol>`).join('');
const distros = [['ubuntu', 'Ubuntu', '26.04'], ['debian', 'Debian', '13'], ['fedora', 'Fedora', '44'], ['alpine', 'Alpine', '3.24'], ['rocky', 'Rocky Linux', '9'], ['almalinux', 'AlmaLinux', '9'], ['opensuse', 'openSUSE', '16']];
const root = lang => lang === 'ko' ? '/' : '/' + lang + '/';
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const htmlWords = obj => typeof obj === 'string' ? escape(obj) : Array.isArray(obj) ? obj.map(htmlWords) : Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, htmlWords(v)]));

export function locales(dir = 'site/i18n') {
  return Object.keys(languages).filter(lang => existsSync(join(dir, lang + '.json')));
}

/** The moving pictures as one script. A section whose scene is not there yet, or says nothing, stays still. */
export function motion(dir = 'site') {
  const entry = read(join(dir, 'motion.js')).replace(/^import \* as (\w+) from '(.+)';$/gm,
    (line, name, path) => existsSync(join(dir, path)) ? line : `const ${name} = {};`);
  return buildSync({
    stdin: {
      contents: entry,
      resolveDir: dir
    },
    format: 'iife',
    bundle: true,
    minify: true,
    write: false,
    logLevel: 'error'
  }).outputFiles[0].contents;
}

function asset(name, bytes) {
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  const parts = parse(name);
  const path = `/app-assets/${parts.name}.${hash}${parts.ext}`;
  writeFileSync('dist' + path, bytes);
  return path;
}

function assets() {
  const paths = Object.entries(symbols.logos).map(([id, d]) => `<symbol viewBox="0 0 24 24" id="${id}"><path d="${d}"/></symbol>`).join('');
  const sprite = asset('symbols.svg', `<svg xmlns="http://www.w3.org/2000/svg">${paths}${crabParts}</svg>`);
  const scenes = readdirSync('site/motion').filter(file => file.endsWith('.css')).sort();
  let styles = ['common.css', 'site.css', ...scenes.map(file => 'motion/' + file)].map(file => read('site/' + file)).join('');
  for (const file of readdirSync('site/fonts').filter(f => /\.woff2?$/.test(f))) {
    styles = styles.replace('./fonts/' + file, asset(file, readFileSync('site/fonts/' + file)));
  }
  const css = asset('site.css', transformSync(styles, {
    loader: 'css',
    minify: true
  }).code);
  const js = asset('site.js', buildSync({
    entryPoints: ['site/site.js'],
    format: 'iife',
    bundle: true,
    minify: true,
    write: false
  }).outputFiles[0].contents);
  return {
    sprite,
    css,
    js,
    motion: asset('motion.js', motion())
  };
}

export function render(lang, words, available, files, release, used = new Set()) {
  const w = new Proxy(htmlWords(words), {
    get(target, key) {
      if (!(key in target)) throw Error(`Missing ${lang}.${key}`);
      used.add(key);
      return target[key];
    }
  });
  const {
    sprite,
    css,
    js,
    motion
  } = files;
  const labels = w.scene;
  const sceneURL = files.sceneURL ?? asset('scenes-' + lang + '.json', JSON.stringify({
    scenes,
    words: labels
  }));
  const media = '/media/firecrab-main-' + (lang === 'ko' ? 'ko' : 'en');
  const poster = media + '-poster.webp';
  const url = domain + root(lang);
  const alternates = [...available, 'x-default'].map(id => `<link rel="alternate" hreflang="${id}" href="${domain + root(id === 'x-default' ? 'en' : id)}">`).join('');
  const languageLinks = available.map(id => `<a data-language="${id}" lang="${id}" href="${root(id)}"${id === lang ? ' aria-current="page"' : ''}>${languages[id]}</a>`).join('');
  const docs = lang === 'ko' ? '' : '/en';
  const dir = lang === 'ar' ? 'rtl' : 'ltr', arrow = dir === 'rtl' ? '←' : '→';
  const links = w.nav.map((label, i) => `<a href="${['#install', docs + '/docs/', docs + '/blog/'][i]}">${label}</a>`).join('');
  const tiles = distros.map(([id, name, version], i) => `<button class="pickb" style="--i:${i}" disabled data-d="${id}" data-title="${name} ${version}" data-color="${COL[id]}">${logo(id, 38)}${name}</button>`).join('');
  const targets = ['/docs/start/#images', '/docs/sandbox/', '#install', '/docs/linux-apps/', '/docs/containers/', '/docs/ai/', '/docs/sandbox/#kept-apart', '/docs/screens/', '/docs/tutorials/three-tier-architecture/'];
  const chapters = w.ch.map(([heading, text, link], i) => {
    const image = art[i](w, {
      scenes,
      sceneURL,
      signs
    });
    const picture = i === 8 ? image : `<div role="img" aria-label="${w.alt[i]}"><div aria-hidden="true">${image}</div></div>`;
    const target = targets[i].startsWith('#') ? targets[i] : docs + targets[i];
    // Thai has no spaces between words, and the dictionary of the browser cuts some borrowed words in two (เทอร์มินัล).
    // A short part between two spaces stays whole; a long one may still break where the browser finds a word.
    const title = lang === 'th' ? heading.split(' ').map(part => part.length > 12 ? part : `<span class="nw">${part}</span>`).join(' ') : heading;
    return `<section class="ch" id="c${i + 1}"><div class="wrap">
      <div><p class="n">0${i + 1}</p><h2>${title}</h2><p class="t">${text}</p>
      <a class="go" href="${target}">${link} ${arrow}</a></div>
      <div class="stage" dir="ltr"><div class="art">${picture}</div>
      <button class="replay" hidden aria-label="${w.againLabel} · ${heading}"${i === 8 ? ` data-pause="${w.pause} · ${heading}" data-play="${w.play} · ${heading}"` : ''}>↻</button></div>
    </div></section>`;
  }).join('');
  const pictures = more(w, lang),
    setup = install(w);
  const systems = w.os.map(([name, requirement, button], i) => {
    const system = ['mac', 'linux', 'windows'][i];
    const action = release[system] ? `<a class="btn ${i ? 'q' : ''}" href="${release[system]}">${button}</a>` : `<details id="packages"><summary class="btn q">${button}</summary>
        ${['deb64', 'debArm', 'rpm64', 'rpmArm'].map(key => `<a href="${release[key]}">${key.endsWith('64') ? 'x86_64' : 'arm64'} .${key.slice(0, 3)}</a>`).join('')}</details>`;
    return `<div class="os" id="${system}">${setup.systems[i] ?? ''}<h3>${name}</h3><p>${requirement}</p>${action}</div>`;
  }).join('');
  const documentPaths = ['/docs/start/', '/docs/commands/', '/docs/sandbox/', '/docs/known-limits/', '/blog/contributing/'];
  const values = {
    lang,
    dir,
    title: 'Firecrab · ' + w.h1.join(' '),
    url,
    alternates,
    css,
    js,
    motion,
    navigation: links.replaceAll('<a ', '<a class="wide" '),
    links,
    github: logo('github', 20),
    sun: icon(sun, 19),
    hamburger: icon('<path d="M3 6h18M3 12h18M3 18h18"/>'),
    languages: languageLinks,
    // On a narrow phone the button keeps one line: 'Bahasa' (language) goes away there.
    languageLabel: (available.length > 2 ? languages[lang] : languages[lang === 'ko' ? 'en' : 'ko']).replace(/^(Bahasa) /, '<span class="pre">$1 </span>'),
    heading: w.h1.map(line => `<span>${line}</span>`).join(' '),
    arrow: icon('<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>', 19),
    crab: crab('hero'),
    tiles,
    search: icon('search', 34),
    tabLogo: logo('ubuntu', 14),
    largeLogo: logo('ubuntu', 96),
    media,
    poster,
    posterURL: domain + poster,
    ring: '<svg class="progress" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" pathLength="1"/></svg>',
    playIcon: icon('<path d="M7 5l12 7-12 7z"/>', 20),
    pauseIcon: icon('<path d="M8 5v14M16 5v14"/>', 20),
    chapters,
    systems,
    copyIcon: setup.copy,
    caret: setup.caret,
    walk: footer(w),
    cards: w.more.map(([h, t], i) => `<div>${pictures[i] ?? ''}<h3>${h}</h3><p>${t}</p></div>`).join(''),
    documents: w.docs.map(([h, t], i) => `<li><a href="${docs + documentPaths[i]}">${h}</a><span>${t}</span></li>`).join('')
  };
  return template.replace(/{{(\w+)}}/g, (_, key) => values[key] ?? w[key]).replaceAll('@sprite', sprite).replace(/\n\s*</g, '<');
}

export function generate({
  preview = false
} = {}) {
  const release = downloads(json('site/release.json'), preview);
  const available = locales();
  if (!available.includes('ko') || !available.includes('en')) throw Error('Korean and English are required.');
  rmSync('dist', {
    recursive: true,
    force: true
  });
  cpSync('public', 'dist', {
    recursive: true
  });
  mkdirSync('dist/app-assets');
  const files = assets();
  const urls = [];
  for (const lang of available) {
    const words = json(`site/i18n/${lang}.json`);
    const used = new Set();
    const html = render(lang, words, available, files, release, used);
    const unused = Object.keys(words).filter(k => !used.has(k));
    if (unused.length || html.includes('undefined')) throw Error(`${lang}: invalid words ${unused}`);
    const path = root(lang);
    mkdirSync('dist' + path, {
      recursive: true
    });
    writeFileSync('dist' + path + 'index.html', html);
    urls.push(`<url><loc>${domain + path}</loc></url>`);
  }
  writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  console.log('Generated', available.join(', '), release.mac.endsWith('/latest') ? '(preview links)' : '');
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  generate({
    preview: process.argv.includes('--preview')
  });
}
