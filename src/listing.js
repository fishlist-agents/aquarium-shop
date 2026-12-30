// One listing engine for categories and search: filters from data, state in the URL.
import { catBy, subBy, CATS, esc, ic, img, money, moneyShort, nf, inStock, best, priceLabel, facts, fitVol, fitLen, tankSizes, unitPrice, purl, comparable, PARTS } from './lib.js';
const PER = 24;
const num = (v, max = 99999) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return n > 0 && n <= max ? n : null; };
const FORM = { 'In-vitro': 'In-vitro cup' };
const list = (a) => Array.isArray(a) ? a : a ? [a] : [];
export const MULTI = {
  cat: ['Category', (p) => [p.c]], type: ['Type', (p) => list(p.tk?.type)], inc: ['Included', (p) => list(p.tk?.inc)],
  place: ['Placement', (p) => list(p.pl?.place)], care: ['Difficulty', (p) => list(p.pl?.care)], light: ['Light', (p) => list(p.pl?.light)], co2: ['Added CO2', (p) => list(p.pl?.co2)], form: ['Form', (p) => list(p.pl?.form)],
  brand: ['Brand', (p) => list(p.b)],
};
const NUM = ['vol', 'len', 'l', 'w', 'h', 'v', 'vmin', 'vmax', 'lmin', 'lmax', 'wmax', 'hmax', 'min', 'max'];
// tank size the customer typed in: how far is a size from it? up to 1 = matches (10% or 3 cm, 15% or 3 L)
export const wanted = (f) => f.l || f.w || f.h || f.v;
const far = (z, f) => {
  const g = (x, want) => want ? Math.abs(x - want) / Math.max(3, want * .1) : 0, [L, W, H] = z.d;
  const side = Math.min(Math.max(g(L, f.l), g(W, f.w)), f.l && f.w ? Math.max(g(W, f.l), g(L, f.w)) : 1e9);
  return Math.max(side, g(H, f.h), f.v ? Math.abs(z.l - f.v) / Math.max(3, f.v * .15) : 0);
};
const LATE = new Set(['terrariums-paludariums', 'breeding-isolation-boxes']); // after the aquariums when someone looks for a size
export const SORTS = { new: 'Newest', low: 'Price: low to high', high: 'Price: high to low', name: 'Name: A to Z' };
export function parse(sp) {
  const f = {}; for (const k of NUM) { const n = num(sp.get(k)); if (n) f[k] = n; }
  for (const k in MULTI) { const v = [...new Set(sp.getAll(k).filter((x) => x && x.length < 60))]; if (v.length) f[k] = v; }
  if (sp.get('stock')) f.stock = 1; if (SORTS[sp.get('sort')]) f.sort = sp.get('sort');
  f.page = Math.max(1, parseInt(sp.get('page')) || 1); return f;
}
export const qs = (f, q) => { const s = new URLSearchParams(); if (q) s.set('q', q); for (const [k, v] of Object.entries(f)) if (k === 'page') { if (v > 1) s.set(k, v); } else for (const x of [].concat(v)) s.append(k, x); const r = s.toString(); return r ? '?' + r : ''; };
export const isFiltered = (f) => Object.keys(f).some((k) => k !== 'page');

function apply(base, f) {
  const hit = [], unknown = [], near = [], want = wanted(f);
  for (const p of base) {
    let ok = true;
    for (const k in MULTI) if (f[k] && !MULTI[k][1](p).some((x) => f[k].includes(x))) { ok = false; break; }
    if (!ok) continue;
    let vs = p.v, unk = false;
    if (f.vol) { const r = vs.filter((v) => fitVol(v, f.vol)); if (r.length) vs = r; else if (vs.some((v) => v.l) || PARTS.has(p.u) || p.tk) continue; else unk = true; }
    if (f.len) { const r = vs.filter((v) => fitLen(v, f.len)); if (r.length) vs = r; else if (vs.some((v) => v.cm || v.ln) || PARTS.has(p.u) || p.tk) continue; else unk = true; }
    if (f.vmin || f.vmax || f.lmin || f.lmax || f.wmax || f.hmax) {
      const z = tankSizes(p); if (!z.length) { if (!p.tk) continue; unk = true; }
      else { const m = z.filter((s) => (!f.vmin || s.l >= f.vmin) && (!f.vmax || s.l <= f.vmax) && (!f.lmin || s.cm >= f.lmin) && (!f.lmax || s.cm <= f.lmax) && (!f.wmax || s.d[1] <= f.wmax) && (!f.hmax || s.d[2] <= f.hmax) && s.vs.length).flatMap((s) => s.vs); if (!m.length) continue; vs = vs.filter((v) => m.includes(v)); if (!vs.length) continue; }
    }
    if (f.min) vs = vs.filter((v) => v.p >= f.min); if (f.max) vs = vs.filter((v) => v.p <= f.max);
    if (f.stock) vs = vs.filter((v) => v.a);
    if (want) { // one entry per size, not per product
      if (p.u !== 'breeding-isolation-boxes') for (const z of tankSizes(p)) { const m = z.vs.filter((v) => vs.includes(v)); if (m.length) near.push({ p, vs: m, z, far: far(z, f) }); }
      continue;
    }
    if (vs.length) (unk ? unknown : hit).push({ p, vs });
  }
  if (want) {
    near.sort((a, b) => LATE.has(a.p.u) - LATE.has(b.p.u) || a.far - b.far || price(a) - price(b));
    hit.push(...near.filter((x) => x.far <= 1)); const rest = near.filter((x) => x.far > 1 && !LATE.has(x.p.u));
    const close = rest.filter((x) => x.far <= 3); return { hit, unknown, close: (close.length || hit.length ? close : rest).slice(0, hit.length ? 6 : 12) };
  }
  return { hit, unknown, close: [] };
}
const price = (x) => best({ v: x.vs }).p;
function order(a, f, keep) {
  const st = (x) => x.vs.some((v) => v.a) ? 0 : 1;
  const fit = (x) => f.vol ? Math.min(...x.vs.filter((v) => v.l).map((v) => v.l[1])) : f.len ? Math.min(...x.vs.map((v) => v.cm ? Math.abs(v.cm[1] - f.len) : v.ln ? Math.abs((v.ln[0] + v.ln[1]) / 2 - f.len) : 999)) : 0;
  const by = { low: (x, y) => price(x) - price(y), high: (x, y) => price(y) - price(x), name: (x, y) => x.p.t.localeCompare(y.p.t), new: (x, y) => (y.p.ts || 0) - (x.p.ts || 0) }[f.sort];
  if (by) return a.sort((x, y) => st(x) - st(y) || by(x, y));
  if (wanted(f)) return a.sort((x, y) => st(x) - st(y)); // already closest first
  if (f.lmin || f.lmax || f.wmax || f.hmax || f.vmin || f.vmax) return a.sort((x, y) => st(x) - st(y) || LATE.has(x.p.u) - LATE.has(y.p.u));
  if (f.vol || f.len) return a.sort((x, y) => st(x) - st(y) || fit(x) - fit(y));
  return keep ? a : a.sort((x, y) => st(x) - st(y));
}
export function card({ p, vs, z }, { eager, cmp } = {}) {
  const v = best({ v: vs }), whole = vs.length === p.v.length, url = purl(p, whole ? null : v), was = vs.length === 1 && v.w;
  const st = vs.some((x) => x.a);
  const eq = z && !['Filter', 'Light'].every((x) => p.tk.inc?.includes(x)) && !LATE.has(p.u) && z.l >= 10;
  const lab = vs.length > 1 && vs.some((x) => x.p !== v.p) ? 'from ' : '';
  return `<li class="it"><a class="im" href="${url}" tabindex="-1" aria-hidden="true">${img(p.g[whole ? 0 : v.g ?? 0], { sizes: '116px', w: [120, 240, 360], eager })}</a><div><h3><a href="${url}">${esc(p.t)}</a></h3>${!whole && v.t ? `<p class="mut">Version: ${esc(v.t)}${vs.length > 1 ? ` and ${vs.length - 1} more` : ''}</p>` : ''}<dl>${facts(p, vs).slice(0, 3).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><span class="pri">${lab}${money(v.p)}</span>${was ? ` <s class="was"><span class="vh">Was </span>${money(v.w)}</s> <span class="sl">Sale</span>` : ''} <span class="${st ? 'mut' : 'out'}">${st ? 'In stock' : 'Sold out'}</span>${eq ? `<br><a class="lk" href="/find?vol=${z.l}&amp;len=${z.cm}">Filters and lights for this size</a>` : ''}${cmp && comparable(p) ? `<label class="cmp"><input type="checkbox" name="p" value="${p.s}" data-c="${p.c}">Compare<span class="vh"> ${esc(p.t)}</span></label>` : ''}</div></li>`;
}
const chip = (label, href) => `<a class="chip" href="${esc(href)}" rel="nofollow">${esc(label)}${ic.x}<span class="vh">, remove filter</span></a>`;
const catName = (h) => catBy.get(h)?.t || h;
const optLabel = (k, v) => k === 'cat' ? catName(v) : k === 'form' ? FORM[v] || v : v;

export function listing({ base, f, path, q = '', keepOrder = false, kind = '' }) {
  const { hit, unknown, close } = apply(base, f), want = wanted(f); order(hit, f, keepOrder); order(unknown, f, keepOrder);
  const all = hit.length, pages = Math.max(1, Math.ceil(all / PER)), pg = Math.min(f.page, pages), show = hit.slice((pg - 1) * PER, pg * PER);
  const url = (g) => path + qs(g, q);
  const without = (k, v) => { const g = { ...f, page: 1 }; if (v === undefined) delete g[k]; else { g[k] = g[k].filter((x) => x !== v); if (!g[k].length) delete g[k]; } return url(g); };
  // ----- chips
  const ch = [];
  if (f.vol) ch.push(chip(`Fits ${nf(f.vol)} L`, without('vol'))); if (f.len) ch.push(chip(`Fits a ${nf(f.len)} cm tank`, without('len')));
  for (const [k, t] of [['l', 'cm long'], ['w', 'cm wide'], ['h', 'cm high'], ['v', 'L']]) if (f[k]) ch.push(chip(`About ${nf(f[k])} ${t}`, without(k)));
  if (f.lmin) ch.push(chip(`From ${nf(f.lmin)} cm long`, without('lmin')));
  if (f.wmax) ch.push(chip(`Up to ${nf(f.wmax)} cm wide`, without('wmax'))); if (f.hmax) ch.push(chip(`Up to ${nf(f.hmax)} cm high`, without('hmax')));
  if (f.vmin) ch.push(chip(`From ${nf(f.vmin)} L`, without('vmin'))); if (f.vmax) ch.push(chip(`Up to ${nf(f.vmax)} L`, without('vmax'))); if (f.lmax) ch.push(chip(`Up to ${nf(f.lmax)} cm long`, without('lmax')));
  for (const k in MULTI) for (const v of f[k] || []) ch.push(chip((['light', 'co2', 'care'].includes(k) ? MULTI[k][0] + ': ' : '') + optLabel(k, v), without(k, v)));
  if (f.min) ch.push(chip(`From ${moneyShort(f.min)}`, without('min'))); if (f.max) ch.push(chip(`Up to ${moneyShort(f.max)}`, without('max'))); if (f.stock) ch.push(chip('In stock', without('stock')));
  const clear = path + (q ? '?q=' + encodeURIComponent(q) : '');
  // ----- filter form
  const has = (fn, n = 2) => base.filter(fn).length >= n, tanks = has((p) => p.tk);
  const ni = (k, label, u) => `<label class="num"><span class="vh">${label}</span><input name="${k}" inputmode="decimal" value="${f[k] || ''}" placeholder="${label.replace(/^(Tank|Price) /, '').replace(/^./, (c) => c.toUpperCase())}">${u}</label>`;
  let form = '';
  if (tanks) form += `<fieldset><legend>Volume</legend><div class="two">${ni('vmin', 'Tank from', 'L')}${ni('vmax', 'Tank to', 'L')}</div></fieldset><fieldset><legend>Length</legend><div class="two">${ni('lmin', 'Tank from', 'cm')}${ni('lmax', 'Tank to', 'cm')}</div></fieldset><fieldset><legend>Width and height up to</legend><div class="two">${ni('wmax', 'Tank width', 'cm')}${ni('hmax', 'Tank height', 'cm')}</div></fieldset>`;
  if (has((p) => !p.tk && p.v.some((v) => v.l))) form += `<fieldset><legend>Suitable for tank volume</legend>${ni('vol', 'Tank volume', 'L')}</fieldset>`;
  if (has((p) => !p.tk && p.v.some((v) => v.cm || v.ln))) form += `<fieldset><legend>Suitable for tank length</legend>${ni('len', 'Tank length', 'cm')}</fieldset>`;
  for (const k in MULTI) {
    if (k === 'cat' && !q) continue;
    const m = new Map(); for (const p of base) for (const x of MULTI[k][1](p)) m.set(x, (m.get(x) || 0) + 1);
    for (const x of f[k] || []) if (!m.has(x)) m.set(x, 0);
    if (m.size < 2 && !f[k]) continue;
    const ORD = { care: ['Easy', 'Medium', 'Hard'], light: ['Low', 'Medium', 'High'], co2: ['Not needed', 'Optional', 'Needed'], place: ['Foreground', 'Midground', 'Background', 'Epiphyte', 'Moss', 'Floating'] }[k];
    const o = [...m].sort((a, b) => ORD ? ORD.indexOf(a[0]) - ORD.indexOf(b[0]) : k === 'brand' ? a[0].localeCompare(b[0]) : b[1] - a[1]);
    form += `<fieldset><legend>${MULTI[k][0]}</legend><div${o.length > 8 ? ' class="sc" tabindex="0" role="group" aria-label="' + MULTI[k][0] + '"' : ''}>${o.map(([x, n]) => `<label class="ck"><input type="checkbox" name="${k}" value="${esc(x)}"${f[k]?.includes(x) ? ' checked' : ''}><span>${esc(optLabel(k, x))} <span class="mut">(${n})</span></span></label>`).join('')}</div></fieldset>`;
  }
  form += `<fieldset><legend>Price</legend><div class="two">${ni('min', 'Price from', 'S$')}${ni('max', 'Price to', 'S$')}</div></fieldset><fieldset><legend>Availability</legend><label class="ck"><input type="checkbox" name="stock" value="1"${f.stock ? ' checked' : ''}>In stock only</label></fieldset>`;
  const hid = (q ? `<input type="hidden" name="q" value="${esc(q)}">` : ''), keep = ['l', 'w', 'h', 'v'].filter((k) => f[k]).map((k) => `<input type="hidden" name="${k}" value="${f[k]}">`).join(''), n = ch.length;
  const sorts = Object.entries(SORTS).map(([k, t]) => `<option value="${k}"${f.sort === k ? ' selected' : ''}>${t}</option>`).join('');
  const nx = (i, t, extra = '') => `<a href="${esc(url({ ...f, page: i }))}"${extra}>${t}</a>`;
  let pager = '';
  if (pages > 1) { const s = [...new Set([1, pg - 1, pg, pg + 1, pages])].filter((i) => i >= 1 && i <= pages); let last = 0; pager = `<nav class="pg" aria-label="Pages">${s.map((i) => { const g = i - last > 1 ? '<span class="g">…</span>' : ''; last = i; return g + (i === pg ? `<span aria-current="page"><span class="vh">Page </span>${i}</span>` : nx(i, `<span class="vh">Page </span>${i}`)); }).join('')}${pg < pages ? nx(pg + 1, 'Next page', ' rel="next"') : ''}</nav>`; }
  const cmp = base.some(comparable);
  const items = show.length ? `<ul class="its">${show.map((x, i) => card(x, { eager: i < 2, cmp })).join('')}</ul>` : close.length ? `<div class="note"><p><b>No tank ${f.stock ? 'in stock ' : ''}has this size.</b> The closest ones are below.</p></div>` : `<div class="note"><p><b>Nothing here matches all of these filters.</b></p><p>Remove one filter above, or <a class="lk" href="${esc(clear)}">clear all filters</a>.</p></div>`;
  const unk = unknown.length && pg === pages ? `<section style="padding-top:28px"><h2 style="font-size:20px">${f.vol || f.vmin || f.vmax ? 'Volume' : 'Size'} not stated by the maker</h2><p style="margin-top:6px">Check the product page or ask us before you order one of these.</p><ul class="its">${unknown.slice(0, 24).map((x) => card(x, { cmp })).join('')}</ul></section>` : '';
  const cl = close.length && pg === pages ? `<section style="padding-top:28px"><h2 style="font-size:20px">Close to your size</h2><ul class="its">${close.map((x) => card(x, { cmp })).join('')}</ul></section>` : '';
  const html = `${n ? `<div class="act w" aria-label="Active filters" role="group">${ch.join('')}<a class="lk" href="${esc(clear)}">Clear all</a></div>` : ''}<div class="lay w"><form class="flt shut" id="flt" action="${path}"><h2 class="vh">Filters</h2>${hid}${keep}${form}${f.sort ? `<input type="hidden" name="sort" value="${f.sort}">` : ''}<button class="btn b2">Show results</button></form><div><div class="bar"><button type="button" class="btn b3 fb nojs-hide" aria-expanded="false" aria-controls="flt">${ic.filter}Filter${n ? ` (${n})` : ''}</button><form class="srt" action="${path}">${hid}${Object.entries(f).filter(([k]) => !['page', 'sort'].includes(k)).flatMap(([k, v]) => [].concat(v).map((x) => `<input type="hidden" name="${k}" value="${esc(x)}">`)).join('')}<label class="vh" for="sort">Sort by</label><select class="sel" id="sort" name="sort"><option value="">${f.vol || f.len || want ? 'Closest fit' : keepOrder ? 'Best match' : 'In stock first'}</option>${sorts}</select><noscript><button class="btn b3">Sort</button></noscript></form><p class="mut" role="status">${all} ${want ? (all === 1 ? 'tank' : 'tanks') + ' about this size' : all === 1 ? 'product' : 'products'}${f.vol ? '. Models rated for more than four times your volume are left out.' : ''}</p></div>${cmp ? '<form action="/compare" id="cf">' : ''}<h2 class="vh">Products</h2>${items}${pager}${cl}${unk}${cmp ? `<div class="stick cs"><div class="w"><span><b role="status">Compare 2 to 4 products</b></span><button class="btn b2">Compare</button></div></div></form>` : ''}</div></div>`;
  return { html, total: all + unknown.length, pages, pg, show };
}
