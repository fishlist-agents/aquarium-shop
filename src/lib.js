import D from './data/catalog.js';
import { CATS } from './taxonomy.js';
import { SITE, RETURNS } from './config.js';
import NAMES from './content/names.js';
import PHOTOS from './data/photos.js';
export { CATS, SITE };
export const P = D.products, UPDATED = D.updated, PROMO = D.promo;
for (const p of P) { // photos with a supplier logo: 0 hides one, [left, top, width, height] shows only that part
  if (!p.g.some((g) => g[0] in PHOTOS)) continue;
  const at = new Map(), l = [];
  p.g.forEach((g, i) => { const c = PHOTOS[g[0]]; if (c === 0) return; at.set(i, l.length); l.push(c ? [g[0], c[2], c[3], c] : g); });
  for (const v of p.v) if (v.g !== undefined) { if (at.has(v.g)) v.g = at.get(v.g); else delete v.g; }
  p.g = l;
}
for (const p of P) if (NAMES[p.s]) { p.o = p.t; p.t = NAMES[p.s]; }
const seenT = new Set(); // same name twice at Fishlist: the price tells the page titles apart
for (const p of P) { if (seenT.has(p.t)) p.tt = `${p.t}, S$${Math.min(...p.v.map((v) => v.p))}`; seenT.add(p.t); }
export const bySlug = new Map(P.map((p) => [p.s, p]));
export const byVar = new Map(P.flatMap((p) => p.v.map((v) => [String(v.i), [p, v]])));
export const byHandle = new Map(P.filter((p) => p.f).map((p) => [p.f, p]));
export const catBy = new Map(CATS.map((c) => [c.h, c]));
export const subBy = new Map(CATS.flatMap((c) => c.subs.map(([h, t]) => [h, { h, t, cat: c }])));
const cnt = new Map(); for (const p of P) { cnt.set(p.c, (cnt.get(p.c) || 0) + 1); if (p.u) cnt.set(p.u, (cnt.get(p.u) || 0) + 1); }
export const count = (h) => cnt.get(h) || 0;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nf = (n, d) => Number(n).toLocaleString('en-SG', { minimumFractionDigits: d ?? 0, maximumFractionDigits: d ?? 2 });
export const money = (n) => 'S$' + nf(n, 2);
export const moneyShort = (n) => 'S$' + nf(n, Number.isInteger(+n) ? 0 : 2);
export const src = (g, w) => `https://cdn.shopify.com/s/files/${g[0]}${g[0].includes('?') ? '&' : '?'}${g[3] ? `crop=region&crop_left=${g[3][0]}&crop_top=${g[3][1]}&crop_width=${g[3][2]}&crop_height=${g[3][3]}&` : ''}width=${w}`;
export function img(g, { sizes = '100vw', w = [160, 320, 480], alt = '', eager = false, cls = '' } = {}) {
  if (!g) return '';
  const ws = w.filter((x) => x <= (g[1] || 9999)); if (!ws.length) ws.push(w[0]);
  return `<img src="${esc(src(g, ws[Math.min(1, ws.length - 1)]))}" srcset="${ws.map((x) => `${esc(src(g, x))} ${x}w`).join(', ')}" sizes="${sizes}" width="${g[1] || 600}" height="${g[2] || 600}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${cls ? ` class="${cls}"` : ''}>`;
}
export const inStock = (p) => p.v.some((v) => v.a);
export const best = (p) => p.v.filter((v) => v.a).sort((a, b) => a.p - b.p)[0] || [...p.v].sort((a, b) => a.p - b.p)[0];
export const priceLabel = (p) => { const s = p.v.filter((v) => v.a), l = s.length ? s : p.v, m = Math.min(...l.map((v) => v.p)); return (l.some((v) => v.p !== m) ? 'from ' : '') + money(m); };
export const range = ([a, b], u) => a === b ? `${nf(a)} ${u}` : a ? `${nf(a)}–${nf(b)} ${u}` : `up to ${nf(b)} ${u}`;
const perBig = (p) => p.c === 'substrate' || p.u === 'marine-salt';
export const unitPrice = (p, v) => { if (!v.k) return ''; const [n, u] = v.k, big = perBig(p); if (!big && n < 10) return ''; const b = big ? 1000 : 100; return `${money(v.p / n * b)} per ${big ? (u === 'ml' ? 'litre' : 'kg') : '100 ' + u}`; };
export const delivery = (p) => p.d7 ? '5–7 days' : 'Within 48 hours';
export const kindOf = (p) => p.pl ? 'plant' : 'dry';
export const br = (k) => SITE.returnsConfirmed ? RETURNS[k] : `<span class="ph">[${RETURNS[k]}]</span>`;
export const purl = (p, v) => `/products/${p.s}${v ? `?variant=${v.i}` : ''}`;
export const I = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
export const ic = { menu: I('<path d="M4 7h16M4 12h16M4 17h16"/>'), search: I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>'), cart: I('<path d="M3 4h3l2.4 11h10L21 7.5H7"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>'), next: I('<path d="M9 5l7 7-7 7"/>'), x: I('<path d="M6 6l12 12M18 6L6 18"/>'), filter: I('<path d="M4 7h16M7 12h10M10 17h4"/>') };

// ---- fit: does a variant suit this tank? ----
export const fitVol = (v, vol) => v.l ? vol >= v.l[0] && vol <= v.l[1] && (v.l[0] > 0 || v.l[1] <= Math.max(100, vol * 4)) : null;
export const fitLen = (v, len) => v.cm ? len >= v.cm[0] - 3 && len <= v.cm[1] + 3 : v.ln ? Math.abs(len - Math.min(Math.max(len, v.ln[0]), v.ln[1])) <= 5 : null;
// outer size of a tank in cm from its label; a round one is as wide as it is long
export const dims = (label) => { const n = (String(label).match(/[\d.]+/g) || []).map(Number); return /^Ø/.test(label) ? [n[0], n[0], n[1]] : n.slice(0, 3); };
// "60x30x36", "60 cm tank", "100 L aquarium" typed into the search field
export function sizeQuery(q) {
  const s = q.toLowerCase().replace(/,/g, '.').trim(), N = '(\\d{1,3}(?:\\.\\d+)?)', X = '\\s*(?:cm)?\\s*[x×*]\\s*', T = '(?:\\s*(?:glass |fish )?(?:tanks?|aquariums?))';
  let m = s.match(new RegExp(`^${N}${X}${N}(?:${X}${N})?\\s*(?:cm)?${T}?$`)); if (m) return { l: +m[1], w: +m[2], ...(m[3] ? { h: +m[3] } : {}) };
  m = s.match(new RegExp(`^${N}\\s*cm${T}$`)); if (m) return { l: +m[1] };
  m = s.match(new RegExp(`^${N}\\s*(?:l|litres?|liters?)${T}$`)); return m ? { v: +m[1] } : null;
}
export const tanksNear = (f) => '/collections/aquariums-sets?' + new URLSearchParams({ ...f, stock: 1 });
export const sizeText = (f) => [f.l && `${nf(f.l)} cm long`, f.w && `${nf(f.w)} cm wide`, f.h && `${nf(f.h)} cm high`, f.v && `${nf(f.v)} L`].filter(Boolean).join(', ');
export function tankSizes(p) { // [{l, cm, label, est, v}] per size, with the variants that match it
  if (!p.tk?.z) return [];
  return p.tk.z.map(([label, l, est, cm], i) => ({ label, l, est, cm, d: dims(label), vs: p.tk.z.length === 1 ? p.v : p.v.filter((v) => v.z === i) }));
}
export const sizeOf = (p, v) => p.tk?.z ? (p.tk.z.length === 1 ? p.tk.z[0] : v.z != null ? p.tk.z[v.z] : null) : null;

// ---- search ----
export const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/₂/g, '2').replace(/[’'`]/g, '').replace(/[^a-z0-9.]+/g, ' ').replace(/\.(?!\d)/g, ' ').trim();
const SYN = { external: 'canister', hob: 'hang', lamp: 'light', lamps: 'light', lights: 'light', filters: 'filter', plants: 'plant', aquariums: 'aquarium', tanks: 'tank', fishtank: 'tank', chillers: 'chiller', heaters: 'heater', pumps: 'pump', stones: 'stone', rocks: 'rock', mosses: 'moss', fertiliser: 'fertilizer', fertilisers: 'fertilizer', antichlorine: 'conditioner', dechlorinator: 'conditioner', soils: 'soil', cabinets: 'cabinet', stands: 'stand', terrariums: 'terrarium', aircon: 'chiller', weed: 'plant' };
const syn = (t) => SYN[t] || t;
let IDX;
const index = () => IDX ||= P.map((p) => {
  const c = catBy.get(p.c), s = subBy.get(p.u);
  return { p, t: new Set(norm(p.t + ' ' + (p.o || '')).split(' ').map(syn)), b: new Set(norm(p.b || '').split(' ')), c: new Set(norm(`${c.t} ${s ? s.t : ''}`).split(' ').map(syn)), v: new Set(norm(p.v.map((v) => v.t).join(' ')).split(' ')), join: norm(p.t).replace(/ /g, '') };
});
export function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9;
  let p2, p1 = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const r = [i]; let m = i; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(p1[j] + 1, r[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1); m = Math.min(m, r[j]); } if (m > max) return 9; p2 = p1; p1 = r; }
  return p1[b.length];
}
const tok = (q, set, w) => {
  if (set.has(q)) return w;
  let s = 0;
  for (const t of set) {
    if (!t) continue;
    if (q.length > 1 && t.startsWith(q)) s = Math.max(s, w * .7);
    else if (q.length > 3 && t.length > 3 && !/\d/.test(q)) { const m = q.length > 6 ? 2 : 1, d = dist(q, t, m); if (d <= m) s = Math.max(s, w * (.5 - d * .12)); else if (q.length > 4 && t.length > q.length) { const e = dist(q, t.slice(0, q.length), 1); if (e <= 1) s = Math.max(s, w * .3); } }
  }
  return s;
};
export function search(q) {
  const qs = norm(q).split(' ').filter((t) => t && !/^(for|the|a|and|with|in|of|to|sg|singapore)$/.test(t)).map(syn); if (!qs.length) return [];
  const joined = qs.join('');
  const run = (all) => index().map((x) => {
    let s = 0;
    for (const t of qs) { const k = Math.max(tok(t, x.t, 10), tok(t, x.b, 9), tok(t, x.v, 6), tok(t, x.c, 5)); if (!k && all) return null; s += k; }
    if (joined.length > 3 && x.join.includes(joined)) s += 8;
    if (!s) return null;
    return { p: x.p, s: s + (inStock(x.p) ? 2 : 0) };
  }).filter(Boolean).sort((a, b) => b.s - a.s);
  let r = run(true); if (!r.length && joined.length > 3) r = index().filter((x) => x.join.includes(joined)).map((x) => ({ p: x.p, s: 1 }));
  return r.map((x) => x.p);
}
export function nearCats(q) {
  const qs = norm(q).split(' ').filter(Boolean).map(syn), out = [];
  for (const c of CATS) for (const [h, t] of [[c.h, c.t], ...c.subs]) { const set = new Set(norm(t).split(' ').map(syn)); const s = Math.max(0, ...qs.map((x) => tok(x, set, 10))); if (s) out.push([h, t, s]); }
  const r = out.sort((a, b) => b[2] - a[2]).slice(0, 5); return r.length ? r : ['aquariums-sets', 'filters-media', 'lighting', 'live-plants', 'water-care'].map((h) => [h, catBy.get(h).t]);
}

// ---- labels ----
export const span = (vs, k, u) => { const m = vs.filter((v) => v[k]).map((v) => Array.isArray(v[k]) ? v[k][1] : v[k]); if (!m.length) return ''; const a = Math.min(...m), b = Math.max(...m); return a === b ? `${nf(a)} ${u}` : `${nf(a)} to ${nf(b)} ${u}`; };
export const fitText = (v) => v.l ? range(v.l, 'L') : v.cm ? range(v.cm, 'cm tank') : v.ln ? range(v.ln, 'cm') : '';
const top = (vs, k, u) => { const m = new Set(vs.filter((v) => v[k]).map((v) => v[k][1])); return `up to ${nf(Math.max(...m))} ${u}${m.size > 1 ? `, ${m.size} sizes` : ''}`; };
// menu order only; the order in taxonomy.js decides where a product belongs
const FIRST = ['glass-tanks', 'all-in-one-tanks', 'tanks-with-cabinet', 'betta-tanks-bowls', 'terrariums-paludariums', 'breeding-isolation-boxes'];
export const subs = (c) => c.subs.filter(([h]) => count(h)).sort((a, b) => PARTS.has(a[0]) - PARTS.has(b[0]) || FIRST.indexOf(a[0]) - FIRST.indexOf(b[0]));
export function facts(p, vs = p.v) { // short facts for cards
  const f = [];
  if (p.tk) {
    const z = tankSizes(p).filter((s) => vs === p.v || s.vs.some((v) => vs.includes(v)));
    if (z.length) { const l = z.map((s) => s.l), c = z.map((s) => s.cm); const r = (a, u) => { const x = Math.min(...a), y = Math.max(...a); return x === y ? `${nf(x)} ${u}` : `${nf(x)} to ${nf(y)} ${u}`; }; f.push(z.length === 1 ? ['Size', z[0].label] : ['Length', r(c, 'cm')], ['Volume', (z.some((s) => s.est) ? 'about ' : '') + r(l, 'L')]); }
    if (p.tk.inc?.length) f.push(['Included', p.tk.inc.join(', ').toLowerCase().replace(/^./, (c) => c.toUpperCase())]);
  } else if (p.pl) {
    if (p.pl.place.length) f.push(['Placement', p.pl.place.join(', ')]);
    if (p.pl.care) f.push(['Difficulty', p.pl.care]);
    if (p.pl.co2) f.push(['Added CO2', p.pl.co2]);
  } else {
    if (vs.some((v) => v.l)) f.push(['For tanks', vs.filter((v) => v.l).length === 1 ? range(vs.find((v) => v.l).l, 'L') : top(vs, 'l', 'L')]);
    else if (vs.some((v) => v.cm)) f.push(['Tank length', top(vs, 'cm', 'cm')]);
    if (vs.some((v) => v.ln)) f.push([p.c === 'lighting' ? 'Light length' : 'Length', vs.filter((v) => v.ln).length === 1 ? range(vs.find((v) => v.ln).ln, 'cm') : span(vs, 'ln', 'cm')]);
    if (vs.some((v) => v.fl)) f.push(['Max flow', span(vs, 'fl', 'L/h')]);
    const u = vs.length === 1 || vs.every((v) => v.k) ? unitPrice(p, best({ v: vs })) : ''; if (u) f.push(['Unit price', u]);
  }
  return f;
}
export const promoOn = () => PROMO && Date.now() < Date.parse(PROMO.ends);
export const returnsShort = (p) => p.pl ? `Send photos within ${br('plants')} of delivery if plants arrive damaged. No change-of-mind returns.`
  : `Unused in original packaging within ${br('changeMind')} days.${p.tk ? ' Tanks that have held water cannot be returned unless faulty.' : ['fish-food', 'water-care'].includes(p.c) ? ' Opened packs cannot be returned unless faulty.' : ''}`;
export const COMPARE = new Set(['aquariums-sets', 'filters-media', 'lighting']);
const NOCMP = new Set(['filter-media', 'spare-parts-accessories', 'brackets-shades', 'breeding-isolation-boxes']);
export const comparable = (p) => COMPARE.has(p.c) && !NOCMP.has(p.u);
export const PARTS = new Set(['filter-media', 'spare-parts-accessories', 'brackets-shades', 'air-stones-accessories', 'pump-spare-parts', 'fans-thermometers']);
