// Local server without wrangler, for tests: node scripts/serve.mjs [port] [--live-site]  (--live-site = as production, preview off)
import http from 'node:http'; import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path';
import { SITE } from '../src/config.js';
if (process.argv.includes('--live-site')) SITE.preview = false;
const app = (await import('../src/index.js')).default, pub = (await import('node:url')).fileURLToPath(new URL('../public/', import.meta.url)), port = +process.argv[2] || 8787;
const T = { js: 'text/javascript', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
http.createServer(async (q, s) => {
  const file = path.join(pub, path.normalize(new URL(q.url, 'http://x').pathname)), ext = path.extname(file).slice(1), gz = /gzip/.test(q.headers['accept-encoding'] || '');
  const send = (st, h, b) => { if (gz && /text|json|xml|javascript/.test(h['content-type'] || '')) { b = zlib.gzipSync(b); h['content-encoding'] = 'gzip'; } s.writeHead(st, h); s.end(b); };
  if (T[ext] && file.startsWith(pub) && fs.existsSync(file)) return send(200, { 'content-type': T[ext], 'cache-control': 'public, max-age=31536000' }, fs.readFileSync(file));
  const c = []; for await (const x of q) c.push(x);
  const r = await app.fetch(new Request(`http://127.0.0.1:${port}${q.url}`, { method: q.method, headers: q.headers, body: c.length ? Buffer.concat(c) : undefined }), {});
  send(r.status, Object.fromEntries(r.headers), Buffer.from(await r.arrayBuffer()));
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
