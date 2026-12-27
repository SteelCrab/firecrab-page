import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function merge(source = 'docs-site/build', dist = 'dist') {
  const read = path => readFileSync(path, 'utf8');
  if (!existsSync(join(dist, 'index.html'))) throw Error('Build the main pages first.');
  if (!existsSync(source)) throw Error('Build the docs first.');
  const roots = dir => ['', ...readdirSync(dir, {
    withFileTypes: true
  }).filter(entry => entry.isDirectory()).map(entry => entry.name)];
  for (const dir of roots(dist)) {
    const path = join(dir, 'index.html');
    if (existsSync(join(dist, path)) && existsSync(join(source, path))) {
      throw Error(`Docs would overwrite ${path}.`);
    }
  }
  const scripts = new Set();
  const map = join(dist, 'sitemap.xml');
  let xml = read(map);
  for (const dir of roots(source)) {
    const sitemap = join(source, dir, 'sitemap.xml');
    if (!existsSync(sitemap)) continue;
    const entries = read(sitemap).match(/<url>.*?<\/url>/gs) ?? [];
    xml = xml.replace('</urlset>', entries.join('') + '</urlset>');
    // Docusaurus puts its color mode bootstrap inline. Allow just that script.
    const page = read(join(source, dir, 'docs/index.html'));
    for (const [, body] of page.matchAll(/<script>(.*?)<\/script>/gs)) {
      scripts.add("'sha256-" + createHash('sha256').update(body).digest('base64') + "'");
    }
  }
  cpSync(source, dist, {
    recursive: true,
    filter: path => path !== join(source, 'sitemap.xml')
  });
  writeFileSync(map, xml);
  const headers = join(dist, '_headers');
  writeFileSync(headers, read(headers).replace("script-src 'self'", "script-src 'self' " + [...scripts].join(' ')));
  console.log('Merged documentation and sitemap.');
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) merge();
