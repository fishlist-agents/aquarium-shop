import { SITE, CATS, P, UPDATED, bySlug, byHandle, byVar, count, purl, sizeQuery, tanksNear } from './lib.js';
import { home } from './pages/home.js';
import { category } from './pages/category.js';
import { product } from './pages/product.js';
import { searchPage, suggest, find, compare, allCats, cartPage } from './pages/shop.js';
import { info, policy, guides, guide, notFound } from './pages/info.js';
import { cart, live } from './cart.js';
import { buildPage } from './pages/build.js';
import { ask, buildData, getTank, tanks, tankOut } from './builder.js';
import { GUIDES } from './content/guides.js';
const MERGED = Object.fromEntries(P.filter((p) => p.m).flatMap((p) => [...p.v].reverse().map((v) => [v.f, [p.s, v.i]])));
const HEAD = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN', 'strict-transport-security': 'max-age=31536000' };
const out = (body, { status = 200, type, cache, noindex } = {}) => new Response(body, { status, headers: { ...HEAD, ...(type ? { 'content-type': type } : {}), ...(cache ? { 'cache-control': cache } : {}), ...(SITE.preview || noindex ? { 'x-robots-tag': 'noindex' } : {}) } });
const json = (o) => out(JSON.stringify(o), { type: 'application/json; charset=utf-8', cache: 'no-store', noindex: true });
const to = (path, url) => new Response(null, { status: 301, headers: { location: path + url.search, ...(SITE.preview ? { 'x-robots-tag': 'noindex' } : {}) } });
const go = (location) => new Response(null, { status: 302, headers: { location, 'cache-control': 'no-store', ...(SITE.preview ? { 'x-robots-tag': 'noindex' } : {}) } });
// addresses of the old preview site
const OLD = { all: '', 'start-your-first-aquarium': 'aquariums-sets', aquariums: 'aquariums-sets', filters: 'filters-media', filtration: 'filters-media', lights: 'lighting', plants: 'live-plants', 'aquatic-plants': 'live-plants', food: 'fish-food', maintenance: 'accessories', 'water-treatment': 'water-care' };
function sitemap() {
  const u = [['/', UPDATED], ['/collections', UPDATED], ['/build', UPDATED], ...CATS.flatMap((c) => [c.h, ...c.subs.map((s) => s[0]).filter(count)]).map((h) => [`/collections/${h}`, UPDATED]), ['/guides', '2026-12-30'], ...GUIDES.map((g) => [`/guides/${g.s}`, '2026-12-30']), ...['about', 'contact', 'delivery', 'faq'].map((h) => [`/pages/${h}`]), ...['terms-of-service', 'shipping-policy', 'refund-policy', 'privacy-policy'].map((h) => [`/policies/${h}`]), ...P.map((p) => [purl(p), UPDATED])];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u.map(([l, d]) => `<url><loc>${SITE.origin}${l}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('')}</urlset>`;
}
const robots = () => `${['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', '*'].map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\nDisallow: /api/\nDisallow: /cart\n\nSitemap: ${SITE.origin}/sitemap.xml\n`;
async function route(req, url) {
  const path = url.pathname, sp = url.searchParams, seg = path.split('/');
  if (path === '/api/cart' && req.method === 'POST') { if (+req.headers.get('content-length') > 20000) return json({ error: 'too large' }); let b; try { b = await req.json(); } catch { b = {}; } return json(await cart(b)); }
  if (path === '/api/ask' && req.method === 'POST') { if (+req.headers.get('content-length') > 8000) return json({ error: 'too large' }); let b; try { b = await req.json(); } catch { b = {}; } return json(ask(b || {})); }
  if (req.method !== 'GET' && req.method !== 'HEAD') return out('Method not allowed', { status: 405, type: 'text/plain' });
  if (path.length > 1 && path.endsWith('/')) return to(path.replace(/\/+$/, '') || '/', url);
  if (path === '/robots.txt') return out(robots(), { type: 'text/plain; charset=utf-8' });
  if (path === '/sitemap.xml') return out(sitemap(), { type: 'application/xml; charset=utf-8' });
  if (path === '/favicon.ico') return to('/img/favicon-48.png', url);
  if (path === '/api/suggest') return json(suggest(sp.get('q') || ''));
  if (path === '/api/live') { const p = bySlug.get(sp.get('s')); if (!p) return json({}); return json((await live(p.v.map((v) => String(v.i)))).out); }
  if (path === '/api/build') { const o = { type: 'application/json; charset=utf-8', noindex: true }; if (!sp.get('tank')) return out(JSON.stringify({ tanks: tanks().map(tankOut) }), o); const t = getTank(sp.get('tank')); return t ? out(JSON.stringify(buildData(t)), o) : out('{}', { ...o, status: 404, cache: 'no-store' }); }
  let h = null;
  if (path === '/') h = home();
  else if (path === '/cart') return out(cartPage(), { cache: 'no-store', noindex: true });
  else if (path === '/search') { const z = sizeQuery(sp.get('q') || ''); if (z) return go(tanksNear(z)); h = searchPage(sp); }
  else if (path === '/find') {
    if (sp.has('for')) { // size form on the home page and in the tank category
      const z = {}; for (const k of ['l', 'w', 'h', 'v']) { const x = parseFloat(String(sp.get(k) || '').replace(',', '.')); if (x > 0 && x < 10000) z[k] = Math.round(x * 10) / 10; }
      if (sp.get('for') !== 'gear') return go(Object.keys(z).length ? tanksNear(z) : '/collections/aquariums-sets');
      const vol = z.v || (z.l && z.w && z.h ? Math.round(z.l * z.w * z.h / 1000) : 0); return go('/find' + (vol || z.l ? '?' + new URLSearchParams({ ...(vol ? { vol } : {}), ...(z.l ? { len: z.l } : {}) }) : ''));
    }
    const n = sp.get('n'); if (n !== null) return new Response(null, { status: 302, headers: { location: `/find?${sp.get('m') === 'len' ? 'len' : 'vol'}=${encodeURIComponent(n)}` } }); h = find(sp); }
  else if (path === '/build') h = buildPage(sp.get('assistant') === '1');
  else if (path === '/compare') h = compare(sp);
  else if (path === '/collections') h = allCats();
  else if (path === '/guides') h = guides();
  else if (seg.length === 3) {
    const s = decodeURIComponent(seg[2]);
    if (seg[1] === 'products') {
      const p = bySlug.get(s); if (p) h = product(p, sp);
      else { const q = byHandle.get(s); if (q) return to(purl(q), url); if (MERGED[s]) return to(`/products/${MERGED[s][0]}?variant=${MERGED[s][1]}`, new URL('http://x')); }
    } else if (seg[1] === 'collections') { h = category(s, sp); if (!h && s in OLD) return to(`/collections${OLD[s] ? '/' + OLD[s] : ''}`, url); }
    else if (seg[1] === 'guides') h = guide(s);
    else if (seg[1] === 'pages') h = info(s);
    else if (seg[1] === 'policies') { if (s === 'contact-information') return to('/pages/contact', url); h = policy(s); }
  }
  if (!h) return out(notFound(), { status: 404, noindex: true });
  return out(h, { noindex: /^\/(search|find|compare)$/.test(path) });
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try { const r = await route(req, url); return req.method === 'HEAD' ? new Response(null, r) : r; }
    catch (e) { console.error(e?.stack || e); return out('Something went wrong. Please try again.', { status: 500, type: 'text/plain; charset=utf-8', cache: 'no-store' }); }
  },
};
