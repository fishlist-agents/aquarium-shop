// Renders every page in memory and checks it. node scripts/check.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import app from '../src/index.js';
import { P, SITE } from '../src/lib.js';
import { ASSET_V, BUILD_V } from '../src/layout.js';
const B = 'https://t.test', get = (u) => app.fetch(new Request(B + u), {});
const pub = fileURLToPath(new URL('../public', import.meta.url)), err = [], warn = [];
const E = (u, m) => err.push(`${u}: ${m}`);
const sm = await (await get('/sitemap.xml')).text();
const queue = [...sm.matchAll(/<loc>([^<]+)/g)].map((m) => m[1].replace(SITE.origin, '')), indexable = new Set(queue);
queue.push('/search?q=canister+filter', '/search?q=canistr+filtr', '/search?q=zzzqx', '/find?vol=120&len=90', '/find', '/compare', '/cart', '/collections/filters-media?vol=100&stock=1&brand=Oase');
const seen = new Set(queue), titles = new Map(), descs = new Map(), ext = new Map(); let n = 0, ld = 0, bytes = 0;
const plain = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const BAD = [[/east[\s-]*ocean/i, 'East Ocean'], [/capricorn/i, 'Capricorn'], [/(^|[^a-z0-9])eo-/i, 'eo-'], [/(^|[^a-z0-9-])cap-/i, 'cap-']];
while (queue.length) {
  const u = queue.shift(), r = await get(u); n++;
  if (r.status >= 300 && r.status < 400) { E(u, 'internal link redirects'); continue; }
  if (r.status !== 200) { E(u, 'status ' + r.status); continue; }
  const h = await r.text(); bytes += h.length;
  if (SITE.preview && r.headers.get('x-robots-tag') !== 'noindex') E(u, 'no noindex header');
  for (const [re, t] of BAD) { const m = h.match(re); if (m) E(u, `supplier trace ${t}: ${h.slice(Math.max(0, m.index - 40), m.index + 40)}`); }
  if (/backdrop-filter|background-clip:\s*text|gradient\(|Bricolage|\bInter\b['",]/.test(h.match(/<style>[\s\S]*?<\/style>/)?.[0] || '')) E(u, 'banned css');
  if (/\bGST\b/.test(h) && !u.startsWith('/policies/')) warn.push(`${u}: mentions GST`);
  if (/NaN|undefined|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) E(u, 'NaN/undefined in page');
  const h1 = (h.match(/<h1[\s>]/g) || []).length; if (h1 !== 1) E(u, `${h1} h1`);
  const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); if (new Set(ids).size !== ids.length) E(u, 'duplicate id');
  for (const m of h.matchAll(/<img [^>]*>/g)) if (!/ width="\d+"/.test(m[0]) || !/ height="\d+"/.test(m[0]) || !/ alt="/.test(m[0])) E(u, 'image without size or alt');
  const t = plain(h.match(/<title>([^<]*)/)[1]), d = plain(h.match(/name="description" content="([^"]*)/)[1]), c = h.match(/rel="canonical" href="([^"]+)/)[1];
  if (indexable.has(u)) {
    if (titles.has(t)) E(u, `title same as ${titles.get(t)}: ${t}`); titles.set(t, u);
    if (descs.has(d)) E(u, `description same as ${descs.get(d)}`); descs.set(d, u);
    if (c !== SITE.origin + u) E(u, 'canonical ' + c); if (d.length > 165 || d.length < 50) warn.push(`${u}: description ${d.length}`);
  }
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { check(u, JSON.parse(m[1]), h); ld++; } catch (e) { E(u, 'json-ld ' + e.message); } }
  for (const m of h.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    const l = plain(m[1]); if (l.startsWith('#') || l.startsWith('mailto:')) continue;
    if (!l.startsWith('/')) { ext.set(l, u); continue; }
    if (/[?&](variant|brand|type|inc|place|care|light|co2|form|min|max|vmin|vmax|lmax|sort|stock|vol|len|cat)=/.test(l) && /[?&]variant=/.test(l) === false && n > 1400) continue;
    if (/variant=/.test(l) && !/^\/products\/[^?]+\?variant=\d+$/.test(l)) E(u, 'odd link ' + l);
    if (/variant=/.test(l)) { const s = l.split('?')[0]; if (!seen.has(s)) { seen.add(s); queue.push(s); } continue; }
    if (!seen.has(l)) { seen.add(l); queue.push(l); }
  }
  for (const m of h.matchAll(/(?:src|href)="(\/(?:img|fonts|app)[^"?]*)/g)) if (!fs.existsSync(pub + m[1])) E(u, 'missing file ' + m[1]);
}
function check(u, j, h) {
  const g = j['@graph']; if (!g?.length) throw new Error('empty graph');
  for (const x of g) {
    if (x['@type'] === 'BreadcrumbList') for (const i of x.itemListElement) if (!i.name || !i.item?.startsWith(SITE.origin)) throw new Error('breadcrumb');
    const off = x['@type'] === 'Product' ? [x] : x['@type'] === 'ProductGroup' ? x.hasVariant : [];
    if (x['@type'] === 'ProductGroup' && (!x.productGroupID || !x.variesBy?.length || x.hasVariant.length < 2)) throw new Error('product group');
    for (const v of off) {
      if (!v.name || !v.image?.length || !(+v.offers.price > 0) || v.offers.priceCurrency !== 'SGD' || !/InStock|OutOfStock/.test(v.offers.availability)) throw new Error('offer ' + v.sku);
      if (v.aggregateRating || v.review) throw new Error('rating');
      if (!h.includes(Number(v.offers.price).toLocaleString('en-SG', { minimumFractionDigits: 2 }))) throw new Error('price not on page ' + v.offers.price);
    }
  }
}
const js = crypto.createHash('sha1').update(fs.readFileSync(pub + '/app.js')).digest('hex').slice(0, 8); if (ASSET_V !== js) E('src/layout.js', `ASSET_V must be '${js}' (public/app.js changed)`);
const bjs = crypto.createHash('sha1').update(fs.readFileSync(pub + '/build.js')).digest('hex').slice(0, 8); if (BUILD_V !== bjs) E('src/layout.js', `BUILD_V must be '${bjs}' (public/build.js changed)`);
for (const f of ['app.js', 'build.js', '_headers']) if (/eo-|east ocean|capricorn/i.test(fs.readFileSync(`${pub}/${f}`, 'utf8'))) E(f, 'supplier trace');
console.log(`${n} pages, ${P.length} products, ${ld} JSON-LD blocks, average HTML ${Math.round(bytes / n / 1024)} KB, ${ext.size} external links`);
console.log([...ext].filter(([l]) => !l.startsWith('https://fishlist.com.sg')).map(([l, u]) => `  external ${l}  (${u})`).slice(0, 40).join('\n'));
console.log(`${warn.length} warnings`); console.log(warn.slice(0, 12).join('\n'));
const { PIC, PICK } = await import('../src/pages/featured.js'), { bySlug: bs } = await import('../src/lib.js');
for (const x of [...PICK, ...Object.values(PIC).map((v) => v[0])]) if (!bs.has(x)) err.push(`home page: no product ${x}`);
const PH = (await import('../src/data/photos.js')).default;
for (const p of bs.values()) { if (!p.g.length) err.push(`no photo left: ${p.s}`); for (const g of p.g) if (PH[g[0]] === 0) err.push(`hidden photo shown: ${p.s}`); for (const v of p.v) if (v.g !== undefined && !p.g[v.g]) err.push(`photo index: ${p.s}`); }
console.log(`${err.length} errors`); console.log(err.slice(0, 40).join('\n')); process.exit(err.length ? 1 : 0);
