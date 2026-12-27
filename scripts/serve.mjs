import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { createGzip } from 'node:zlib';
import { pathToFileURL } from 'node:url';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.xml': 'application/xml'
};

export function serve(port = 0, directory = 'dist') {
  const root = resolve(directory);
  const csp = readFileSync(join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)?.[1];
  const redirects = new Map(readFileSync(join(root, '_redirects'), 'utf8').trim().split('\n').map(line => {
    const [path, url, status] = line.split(/\s+/);
    return [path, {
      url,
      status
    }];
  }));
  const server = createServer((req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const redirect = redirects.get(path);
      if (redirect) return res.writeHead(+redirect.status, {
        Location: redirect.url
      }).end();
      let file = join(root, path);
      if (!file.startsWith(root + sep) && file !== root) throw Error();
      if (statSync(file).isDirectory()) file = join(file, 'index.html');
      const size = statSync(file).size;
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      const start = Number(range?.[1] || 0),
        end = Math.min(Number(range?.[2] || size - 1), size - 1);
      if (start > end) return res.writeHead(416).end();
      if (range) res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
      if (csp && extname(file) === '.html') res.setHeader('Content-Security-Policy', csp);
      // Text goes out packed, as Cloudflare sends it: a measurement here then means the same as there.
      if (!range && /\.(html|css|js|json|svg|xml)$/.test(file) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
        res.writeHead(200, {
          'Content-Type': types[extname(file)] || 'application/octet-stream',
          'Content-Encoding': 'gzip',
          Vary: 'Accept-Encoding'
        });
        const packed = createReadStream(file).pipe(createGzip());
        res.on('close', () => packed.destroy());
        return packed.pipe(res);
      }
      res.writeHead(range ? 206 : 200, {
        'Accept-Ranges': 'bytes',
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Content-Length': end - start + 1
      });
      const stream = createReadStream(file, {
        start,
        end
      });
      res.on('close', () => stream.destroy());
      stream.pipe(res);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  return new Promise(resolve => {
    server.listen(port, '127.0.0.1', () => resolve({
      server,
      url: 'http://127.0.0.1:' + server.address().port
    }));
  });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {
    url
  } = await serve(5173);
  console.log(url);
}
