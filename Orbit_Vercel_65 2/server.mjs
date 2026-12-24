
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat, realpath } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import backend from './lib/backend.mjs';

const root = await realpath(
  fileURLToPath(new URL('./public/', import.meta.url))
);

const db = process.env.DATABASE_URL
  ? (await import('./lib/db.mjs')).makeDB(process.env.DATABASE_URL)
  : undefined;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain'
};

const assets = {
  async fetch(req) {
    if (!['GET', 'HEAD'].includes(req.method)) {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      const path = decodeURIComponent(new URL(req.url).pathname);
      let f = resolve(root, '.' + path);

      if (f !== root && !f.startsWith(root + sep)) {
        return new Response('Not found', { status: 404 });
      }

      let s;

      try {
        s = await stat(f);
        if (s.isDirectory()) {
          f = resolve(f, 'index.html');
          s = await stat(f);
        }
      } catch {
        if (extname(f)) throw Error();
        f += '.html';
        s = await stat(f);
      }

      f = await realpath(f);

      if (!f.startsWith(root + sep) || !s.isFile()) {
        throw Error();
      }

      return new Response(
        req.method === 'HEAD'
          ? null
          : Readable.toWeb(createReadStream(f)),
        {
          headers: {
            'Content-Type':
              types[extname(f)] || 'application/octet-stream',
            'Content-Length': String(s.size),
            'X-Content-Type-Options': 'nosniff'
          }
        }
      );
    } catch {
      return new Response('Not found', { status: 404 });
    }
  }
};

http.createServer(async (req, res) => {
  try {
    const origin =
      process.env.RENDER_EXTERNAL_URL ||
      `http://localhost:${process.env.PORT || 3000}`;

    const url = new URL(req.url, origin);

    if (url.origin !== new URL(origin).origin) {
      res.writeHead(400);
      return res.end();
    }

    if (['GET','HEAD'].includes(req.method) && url.pathname.endsWith('/index.html') && !url.pathname.startsWith('/api/')) {
      url.pathname = url.pathname.slice(0,-10);
      res.writeHead(308,{Location:url.pathname.replace(/^\/+/, '/') + url.search});
      return res.end();
    }

    const opts = {
      method: req.method,
      headers: req.headers
    };

    if (!['GET', 'HEAD'].includes(req.method)) {
      opts.body = Readable.toWeb(req);
      opts.duplex = 'half';
    }

    const response = await backend.fetch(
      new Request(url, opts),
      {
        ...process.env,
        NEXUS_DB: db,
        ASSETS: assets
      }
    );

    for (const [k, v] of response.headers) {
      if (k !== 'set-cookie') res.setHeader(k, v);
    }

    const cookies = response.headers.getSetCookie();

    if (cookies.length) {
      res.setHeader('Set-Cookie', cookies);
    }

    res.statusCode = response.status;

    if (response.body && req.method !== 'HEAD') {
      Readable.fromWeb(response.body).pipe(res);
    } else {
      res.end();
    }
  } catch (e) {
    console.error(e);

    if (!res.headersSent) {
      res.writeHead(500, {
        'Content-Type': 'application/json'
      });
    }

    res.end('{"error":"Server error"}');
  }
}).listen(
  Number(process.env.PORT || 3000),
  '0.0.0.0',
  () => console.log('Orbit listening')
);
