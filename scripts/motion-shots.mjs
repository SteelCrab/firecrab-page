// Pictures of one scene at given times on one sheet, or the whole scene as an animated WebP.
//   node scripts/motion-shots.mjs 4 --lang ko --theme light --width 1280 --at 0,400,900,end --out sheet.png
//   node scripts/motion-shots.mjs 4 --film scene.webp
// The scene is the name of its file in site/motion, or "first" for the first screen.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';
const { values: options, positionals: [name] } = parseArgs({
  allowPositionals: true,
  options: {
    lang: { type: 'string', default: 'ko' },
    theme: { type: 'string', default: 'light' },
    width: { type: 'string', default: '1280' },
    at: { type: 'string', default: '0,400,900,1500,2200,3000,4000,end' },
    out: { type: 'string' },
    film: { type: 'string' }
  }
});
const newest = Math.max(...readdirSync('site', { recursive: true }).map(file => statSync('site/' + file).mtimeMs));
if (!existsSync('dist/index.html') || statSync('dist/index.html').mtimeMs < newest) throw Error('site/ is newer than dist/. Run npm run build:site first.');

const scenes = name === 'first' ? [{ root: '.hero' }] : [(await import(`../site/motion/${name}.mjs`)).default].flat();
const roots = scenes.map(({ root, apart = 0 }, i) => [root, apart * i]);
const width = +options.width;
const { server, url } = await serve();
const browser = await launch();
const page = await browser.newPage({
  locale: options.lang,
  colorScheme: options.theme,
  viewport: { width, height: 900 },
  deviceScaleFactor: width < 600 ? 2 : 1
});
// The first screen moves with CSS: hold its animations in the first frame and move them like a scene.
if (name === 'first') await page.addInitScript(() => requestAnimationFrame(function hold() {
  const all = document.readyState === 'loading' ? [] : document.querySelector('.hero').getAnimations({ subtree: true });
  if (!all.length) return requestAnimationFrame(hold);
  const seek = ms => all.forEach(animation => {
    animation.pause();
    animation.currentTime = ms;
  });
  seek(0);
  document.querySelector('.hero').__scene = {
    seek, length: Math.max(...all.map(animation => animation.effect.getComputedTiming().endTime)),
    finish: () => all.forEach(animation => animation.cancel())
  };
}));
await page.goto(url + (options.lang === 'ko' ? '/' : `/${options.lang}/`));
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(roots => roots.every(([root]) => document.querySelector(root).__scene), roots);
await page.evaluate(roots => {
  const own = roots.map(([root]) => document.querySelector(root));
  // The words around the pictures and all other scenes stand still.
  for (const element of document.querySelectorAll('body *')) if (!own.includes(element)) element.__scene?.finish();
  return Promise.all(own.map(root => root.__scene.load?.()));
}, roots);

/** Go to a time and take the picture of all stages of the scene. Without the two frames, parts that are not painted yet are missing in it. */
async function shot(ms) {
  await page.evaluate(([roots, ms]) => {
    for (const [root, wait] of roots) {
      const { __scene: scene } = document.querySelector(root);
      if (ms === 'end') scene.finish();
      else scene.seek(Math.max(0, ms - wait));
    }
    return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, [roots, ms]);
  return page.screenshot({ clip });
}
const area = () => page.evaluate(roots => {
  const boxes = roots.map(([root]) => document.querySelector(root).getBoundingClientRect());
  const left = Math.max(0, Math.min(...boxes.map(b => b.left)) - 24), top = Math.min(...boxes.map(b => b.top)) - 24;
  return {
    x: left, y: Math.max(0, top),
    width: Math.min(innerWidth, Math.max(...boxes.map(b => b.right)) + 24) - left,
    height: Math.max(...boxes.map(b => b.bottom)) + 24 - top
  };
}, roots);
const length = await page.evaluate(roots => Math.max(...roots.map(([root, wait]) => document.querySelector(root).__scene.length + wait)), roots);
await page.evaluate(roots => roots.forEach(([root]) => document.querySelector(root).__scene.seek(0)), roots);
await page.setViewportSize({ width, height: Math.max(900, Math.ceil((await area()).height) + 160) });
await page.evaluate(root => {
  document.documentElement.style.scrollBehavior = 'auto';
  scrollTo(0, scrollY + document.querySelector(root).getBoundingClientRect().top - 110);
}, roots[0][0]);
const clip = await area();

if (options.film) {
  const step = 40, frames = [];
  for (let ms = 0; ms < length + step; ms += step) {
    const picture = await shot(Math.min(ms, length)), size = Buffer.alloc(4);
    size.writeUInt32BE(picture.length);
    frames.push(size, picture);
  }
  const join = `
import io, sys
from PIL import Image
pipe, frames = sys.stdin.buffer, []
while size := pipe.read(4):
    frames.append(Image.open(io.BytesIO(pipe.read(int.from_bytes(size, 'big')))).convert('RGB'))
frames[0].save(sys.argv[1], save_all=True, append_images=frames[1:], duration=[${step}] * (len(frames) - 1) + [1200], loop=0, quality=80)`;
  const { status, stderr } = spawnSync('uv', ['run', '-q', '--offline', '--no-project', '--with', 'pillow', 'python', '-I', '-c', join, options.film], { input: Buffer.concat(frames) });
  if (status) throw Error(String(stderr));
  console.log(options.film, frames.length / 2, 'frames');
}
if (options.out || !options.film) {
  const out = options.out ?? `motion-${name}-${options.lang}-${options.theme}-${width}.png`;
  const cells = [];
  for (const time of options.at.split(',')) {
    const picture = await shot(time === 'end' ? time : +time);
    cells.push(`<figure><figcaption>${time === 'end' ? 'end' : time + ' ms'}</figcaption><img src="data:image/png;base64,${picture.toString('base64')}"></figure>`);
  }
  const cell = Math.max(560, Math.round(clip.width * (width < 600 ? 2 : 1)));
  const sheet = await browser.newPage({ viewport: { width: cell * 2 + 48, height: 400 } });
  await sheet.setContent(`<style>body{margin:16px;background:#808080;color:#fff;font:600 20px/28px system-ui}main{display:grid;grid-template-columns:repeat(2,${cell}px);gap:12px 16px}figure{margin:0}img{display:block;width:100%}</style>
    ${name} · ${options.lang} · ${options.theme} · ${width} · ${length} ms<main>${cells.join('')}</main>`);
  writeFileSync(out, await sheet.screenshot({ fullPage: true }));
  console.log(out);
}
await browser.close();
server.close();
