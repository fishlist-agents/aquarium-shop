#!/usr/bin/env node
// Refreshes src/data/catalog.js from the public Fishlist storefront feed. Read only: it never writes to Shopify.
//   node scripts/refresh-data.mjs                 fetch live data
//   node scripts/refresh-data.mjs --cache <dir>   reuse a feed saved by an earlier run
// Attributes not in the public feed (tank size, GTIN) come from data/enrichment.json, see scripts/build-enrichment.py.
import fs from 'node:fs';
import path from 'node:path';
import { CATS, classify, subOf } from '../src/taxonomy.js';
const ROOT = path.join(import.meta.dirname, '..');
const SRC = 'https://fishlist.com.sg';
const rd = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f)));
const RULES = rd('rules.json'), FIT = rd('fit-overrides.json'), ENR = rd('enrichment.json');
const ci = process.argv.indexOf('--cache');
const cache = ci > 0 ? process.argv[ci + 1] : null;

async function feed(p) {
  const out = [];
  for (let page = 1; page < 60; page++) {
    let r;
    for (let k = 0; k < 4; k++) { r = await fetch(`${SRC}${p}/products.json?limit=250&page=${page}`); if (r.ok) break; await new Promise((s) => setTimeout(s, 1500 * (k + 1))); }
    if (!r.ok) throw new Error(`${p} page ${page}: HTTP ${r.status}`);
    const a = (await r.json()).products; out.push(...a);
    if (a.length < 250) return out;
  }
  throw new Error('too many pages');
}
let all, plants, promo;
if (cache && fs.existsSync(cache + '/feed.json')) ({ all, plants, promo } = JSON.parse(fs.readFileSync(cache + '/feed.json')));
else {
  [all, plants, promo] = await Promise.all([feed(''), feed('/collections/aquatic-plants'), RULES.promo ? feed('/collections/' + RULES.promo.collection).then((a) => a.map((p) => p.handle)) : []]);
  plants = plants.map((p) => p.handle);
  if (cache) { fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(cache + '/feed.json', JSON.stringify({ all, plants, promo })); }
}
if (all.length < 1000) throw new Error('Feed looks incomplete: ' + all.length + ' products. Nothing written.');

const rep = { live: 0, liveUntagged: [], brand: [], noImage: [], noPrice: [], ambiguous: [], suspicious: [], plantsAdded: [], supplierText: [], merged: [] };
const plantSet = new Set([...plants, ...RULES.livePlantsOutsideCollection]);
for (const p of all) if (p.handle.startsWith('cap-') && !RULES.notPlants.includes(p.handle)) plantSet.add(p.handle);
const reBrand = new RegExp(RULES.excludedBrands), reUnt = new RegExp(RULES.untypedAllowed), reSup = new RegExp(RULES.supplierNames, 'i');
const EMO = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]/gu;
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0|\ufeff/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function cleanHtml(h) {
  h = h.replace(/<(style|script|iframe|svg|button|form)[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(EMO, '').replace(/\ufeff/g, '');
  h = h.replace(/<(\/?)([a-z0-9]+)([^>]*)>/gi, (m, c, t) => {
    t = t.toLowerCase();
    if (/^h[1-6]$/.test(t)) return `<${c}h3>`;
    if (t === 'b') t = 'strong';
    if (/^(p|ul|ol|li|table|thead|tbody|tr|td|th|strong|br)$/.test(t)) return `<${c}${t}>`;
    if (t === 'div') return c ? '</p>' : '<p>';
    return '';
  });
  // Delivery, promo and store sentences are replaced by this shop's own delivery information.
  h = h.replace(/<(p|li|h3)>((?:(?!<\/?(?:p|li|h3|table|ul)>)[\s\S])*)<\/\1>/g, (m, t, b) => /delivery time is|free (delivery|shipping)|^\s*(#\w+ ?\w*\s*)+$|fishlist|whatsapp|installation service|self.?collect/i.test(b) ? '' : m);
  for (let i = 0; i < 4; i++) h = h.replace(/<(p|li|h3|strong|td|tr|tbody|table|ul|ol)>(\s|&nbsp;|\u00a0|<br>)*<\/\1>/g, '').replace(/<p>\s*<p>/g, '<p>').replace(/<\/p>\s*<\/p>/g, '</p>').replace(/<(\w+)><h3>|<\/h3><\/\1>/g, (m) => m.includes('/') ? '</h3>' : '<h3>');
  h = h.replace(/<h3><strong>/g, '<h3>').replace(/<\/strong><\/h3>/g, '</h3>').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ').replace(/<table>/g, '<div class="tw"><table>').replace(/<\/table>/g, '</table></div>');
  return h.trim();
}
const FLUFF = /\b(lush|vibrant|premium|stunning|hardy|elegant|rare|classic|exquisite|beautiful|spectacular|miniature|live|aquariums?|aquatic|plants?|easy care|easy|decor|freshwater|aquascape|fast growing|low light|compact(?= (staurogyne|anubias)))\b/gi;
const PN = { 'aquatic-pennywort-live-plant-easy-care-midground-aquarium-decor': 'Pennywort', 'beautiful-live-aquarium-moss-on-ceramic-3-hole-easy-aquatic-plant': 'Moss on ceramic, 3 holes', 'easy-care-freshwater-aquatic-plant-sagittaria-sabulata-live-aquarium-foreground-midground-plant': 'Sagittaria subulata', 'premium-live-aquarium-moss-on-natural-driftwood-easy-care-aquatic-decor': 'Moss on driftwood', 'premium-live-moss-hexagonal-aquarium-pavilion-decor-for-fish-tanks': 'Moss on hexagonal pavilion', 'marimo-moss-ball-shrimps-favourite': 'Marimo moss ball', 'vibrant-live-aquatic-water-lily-plant-for-beautiful-freshwater-aquariums': 'Water lily', 'premium-eleocharis-acicularis-dwarf-hairgrass-live-aquarium-plant-carpet-tc': 'Eleocharis acicularis dwarf hairgrass, in-vitro cup', 'premium-eleocharis-acicularis-needle-leaf-grass-tissue-culture-aquatic-plant': 'Eleocharis acicularis needle leaf grass, in-vitro cup', 'pista-stratiotes-water-lettuce-live-floating-aquarium-plant': 'Pistia stratiotes (water lettuce)', 'java-moss-vesicularis-dubyana-packet-live-aquarium-moss-plant': 'Java moss (Vesicularis dubyana), packet', 'vibrant-aquarium-christmas-moss-mesh-easy-live-plant-for-stunning-aquascapes': 'Christmas moss on mesh', 'classic-anubias-barteri-live-aquarium-plant-potted-easy-care-low-light': 'Anubias barteri, potted', 'lush-anubias-golden-nana-aquarium-plant-potted-easy-care-low-light-aquatic': 'Anubias Golden Nana, potted', 'lush-mixed-wabi-kusa-aquatic-plant-ball-for-stunning-aquascapes': 'Mixed wabi-kusa ball', 'vibrant-mixed-aquatic-plants-wabikusa-ball-for-easy-aquarium-ecosystem': 'Mixed plants wabi-kusa ball', 'live-christmas-moss-on-natural-rocks-easy-care-aquarium-plant-decor': 'Christmas moss on rock', 'live-christmas-moss-aquarium-plant-on-plate-easy-aquascaping': 'Christmas moss on plate', 'vibrant-rotala-red-green-mixed-aquatic-plants-easy-care-aquarium-decor': 'Rotala red and green mix', 'cap-mosses-1-branch': 'Moss on a branch', 'lilaeopsis-brasiliensis-dwarf-micro-sword-aquarium-plant-carpet-foreground': 'Lilaeopsis brasiliensis (dwarf micro sword)', 'echinodorus-tenellus-aquatic-carpet-grass-fast-growing-foreground-aquarium-plant': 'Echinodorus tenellus', 'pogostemon-helferi-downoi-little-star-aquatic-foreground-plant-for-aquariums': 'Pogostemon helferi ‘Downoi’', 'java-fern-microsorium-pteropus-live-aquatic-plant-tied-on-rock-aquarium-decor': 'Java fern (Microsorum pteropus) on rock', 'hardy-java-fern-live-aquatic-plant-for-aquarium-background-midground-easy-care': 'Java fern', 'microsorum-pteropus-java-fern-aquarium-plant-easy-care-live-freshwater-plant-for-fish-tanks': 'Java fern (Microsorum pteropus)', 'vibrant-red-diamond-sword-plant-easy-care-aquarium-midground-live-plant': 'Red Diamond sword', 'vibrant-anubias-apple-green-aquarium-plant-for-easy-low-light-aquascaping': 'Anubias Apple Green', 'live-glossostigma-elatinoides-aquarium-plant-plate-for-lush-foreground-carpet': 'Glossostigma elatinoides on plate', 'lush-green-eleocharis-acicularis-mini-hair-grass-aquarium-plant-pot': 'Eleocharis acicularis mini hairgrass, pot', 'vibrant-green-rotala-rotundifolia-aquatic-plant-for-freshwater-aquariums-wabikusa': 'Rotala rotundifolia green, wabi-kusa', 'vibrant-pink-melawi-bucephalandra-live-aquarium-plant-low-maintenance-aquatic-beauty': 'Bucephalandra Pink Melawi', 'vibrant-bucephalandra-pink-melawi-live-aquarium-plant-on-mini-wood-easy-care': 'Bucephalandra Pink Melawi on mini wood', 'floating-azolla-caroliniana-live-aquarium-plant-easy-care-packet': 'Azolla caroliniana, packet', 'vibrant-red-root-floaters-live-aquarium-plant-packet-easy-floating-aquatic-decor': 'Red root floaters, packet' };
function plantName(p) {
  if (PN[p.handle]) return PN[p.handle];
  let t = p.title.split(/ [-–] |: |, (?!Vibrant)/)[0].replace(/^Lush, /, '').split(/ for /i)[0].replace(FLUFF, ' ').replace(/\b(midground|foreground|background|flora|foliage)\b/gi, ' ').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
  t = t.replace(/^(red|green) (?=[A-Z])/i, '').replace(/\bTied on\b/i, 'on').replace(/\bTied to\b/i, 'on').replace(/\(Tie on Mesh\)/i, 'on mesh').replace(/\(MESH\)/i, 'on mesh').replace(/\(?wabi ?-?kusa\)?/i, 'wabi-kusa');
  return t[0].toUpperCase() + t.slice(1);
}
const uniq = (a) => [...new Set(a)];
function plantInfo(p) {
  const t = {}, body = p.body_html;
  for (const m of body.matchAll(/<tr[^>]*>\s*<t[dh][^>]*>([\s\S]*?)<\/t[dh]>\s*<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)) t[text(m[1]).replace('₂', '2').replace(/:$/, '').toLowerCase()] = text(m[2]);
  const find = (re) => Object.entries(t).find(([k]) => re.test(k))?.[1] || '';
  const e = ENR.products[p.handle] || {}, tags = new Set(p.tags);
  const place = [];
  const pl = [...[].concat(e.placement || []), find(/placement|position/), ...['background', 'midground', 'foreground', 'carpeting', 'epiphytes', 'mosses'].filter((x) => tags.has('col-' + x + '-plants') || tags.has('col-' + x))].join(' ');
  for (const [k, re] of [['Moss', /moss/i], ['Epiphyte', /epiphyt/i], ['Foreground', /foreground|carpet/i], ['Midground', /mid-?ground/i], ['Background', /background/i], ['Floating', /float/i]]) if (re.test(pl) || (k === 'Floating' && /floating|floaters/i.test(p.title))) place.push(k);
  const c = find(/care level|difficulty|care$|maintenance/) || [].concat(e.care || []).filter((x) => /easy|medium|hard|advanced/i.test(x)).join(' ') || (tags.has('col-easy-plants') ? 'Easy' : tags.has('col-medium-plants') ? 'Medium' : '');
  const care = /easy|beginner|low/i.test(c) ? 'Easy' : /medium|moderate|intermediate/i.test(c) ? 'Medium' : /hard|difficult|advanced|expert|high/i.test(c) ? 'Advanced' : null;
  const l = find(/^light(ing)?\b|light (level|need|req)/);
  const light = uniq([/low/i.test(l) && 'Low', /medium|moderate/i.test(l) && 'Medium', /high|bright|strong/i.test(l) && 'High'].filter(Boolean));
  const k = find(/co2/) || (tags.has('col-co2-required-plants') ? 'Required' : tags.has('col-non-co2-plants') ? 'Not required' : '');
  const co2 = !k ? null : /not (required|need|necess)|^no\b|none|non-co2|low to none|without/i.test(k) ? 'Not needed' : /optional|recommend|benefi|low|moderate|medium/i.test(k) ? 'Optional' : /required|yes|high|essential|necessary/i.test(k) ? 'Needed' : null;
  const s = p.title;
  const form = /tissue|\(TC\)|in.?vitro/i.test(s) ? 'In-vitro' : /potted|\bpot\b/i.test(s) ? 'Potted' : /wabi/i.test(s) ? 'Wabi-kusa' : /rock|stone|lava|wood|bonsai|coconut|ceramic|mesh|plate|branch|turtle|pavilion|pagoda/i.test(s) ? 'On rock, wood or mesh' : null;
  return { place, care, light, co2, form };
}
const num = (s) => Number(String(s).replace(',', '.'));
function tankInfo(p) {
  const e = ENR.products[p.handle]; if (!e?.type && !e?.sizes) return null;
  const sizes = (e.sizes || []).map((s) => { const d = s.split(' · '); const n = d[0].match(/[\d.]+/g)?.map(num) || []; return { s: d[0].replace(/×/g, ' × ').replace(/ +/g, ' '), l: num((d[1] || '').match(/[\d.]+/)?.[0] || 0) || null, est: /~/.test(d[1] || ''), cm: n[0] || null, n }; });
  return { type: e.type ? [].concat(e.type) : [], inc: e.includes ? [].concat(e.includes) : [], sizes };
}
function matchSize(v, sizes, idx, count) {
  if (sizes.length === 1) return sizes[0];
  const t = v.title.replace(/[*×X]/g, 'x').replace(/x\s*H/gi, 'x').replace(/^.*Tank\s*:\s*/, '');
  const seq = t.match(/\d+(\.\d+)?\s*(?:cm)?\s*x\s*\d+(\.\d+)?\s*(?:cm)?\s*x\s*\d+(\.\d+)?/);
  if (seq) { const q = seq[0].match(/\d+(\.\d+)?/g).map(Number); const hit = sizes.filter((z) => q.every((x, i) => Math.abs(x - z.n[i]) < 0.6)); return hit.length === 1 ? hit[0] : null; }
  if (/\d\s*x\s*\d/.test(t)) return null;
  const nums = (t.match(/\d+(\.\d+)?/g) || []).map(Number);
  for (const f of [(z) => z.cm, (z) => z.cm * 10, (z) => z.l]) { const hit = sizes.filter((z) => nums.some((x) => x === f(z))); if (hit.length === 1) return hit[0]; }
  // Same number of variants and sizes, both listed in the maker's order.
  if (count === sizes.length) return sizes[idx];
  return null;
}
const FITCATS = /^(filters-media|pumps-air|heating-cooling|lighting)$/;
function lightLen(t) {
  let m = t.match(/(\d{2,3}(?:\.\d)?)\s*[-–]\s*(\d{2,3})\s*cm/i); if (m) return [num(m[1]), num(m[2])];
  m = t.match(/(\d{2,3}(?:\.\d)?)\s*cm/i); if (m) return [num(m[1]), num(m[1])];
  m = t.match(/(\d{3,4})\s*mm/); if (m) return [num(m[1]) / 10, num(m[1]) / 10];
  return null;
}
function pack(t) { // pack size for unit prices
  const m = [...t.matchAll(/(?<![\d.\/-])(\d+(?:[.,]\d+)?)\s*(ml|millilit\w*|litres?|liters?|ltr|l|kg|g|grams?)\b(?!\s*\/)/gi)];
  if (m.length !== 1) return null;
  const n = num(m[0][1]), u = m[0][2].toLowerCase(); if (!n) return null;
  if (/^m/.test(u)) return [n, 'ml']; if (/^l/.test(u)) return [n * 1000, 'ml']; if (u === 'kg') return [n * 1000, 'g']; return [n, 'g'];
}
const BR = ['Aquaforest', 'ANS', 'JBL', 'UP Aqua', 'Oase', 'Zhen De', 'SUNSUN', 'PF Lux', 'PF', 'Hailea', 'Biozym', 'Week Aqua', 'Juwel', 'Prodac', 'Anubias', 'biOrb', 'Aquapro', 'Salifert', 'Shiruba', 'JUN', 'CADE', 'Jeneca', 'NT Labs', 'GlasGarten', 'Jebao', 'Bioloark', 'Dr. Bassleer', 'Odyssea', 'Zetlight', 'Boyd', 'FROK', 'MADFU', 'Qanvee', 'ORCA', 'Easy Aqua', 'DiscusFood', 'SUDO', 'DAB', 'Tropica', 'SaltyShrimp', 'Soundtech', 'Tsurumi', 'Roxin', 'Xinyou', 'Pro-Feed', 'ISTA', 'Ebang', 'AST', 'Litiaquaria', 'Nomoypet', 'Eden', 'NALA', 'Lilliphut', 'Trans Instrument', 'NF', 'SL Aqua', 'CZ Aqua', 'Mius', 'Kingrate', 'Nature Grains', 'Nemolight', 'Porpoise', 'Weiao', 'DYT', 'Terrestrial Plane', 'TOM', 'VEN', 'Powerhouse', 'Angel'];
const VEN = { 'Zhen De': 'Zhen De', 'RQ Decoration': 'RQ' };
const brand = (p) => { const t = p.title.replace(/^weekaqua/i, 'Week Aqua').replace(/^profeed/i, 'Pro-Feed').toLowerCase(); const b = BR.find((x) => t.startsWith(x.toLowerCase() + ' ') || t.startsWith(x.toLowerCase() + ':')); if (b) return b === 'Anubias' && !/tank|set/i.test(p.title) ? null : b; return /^(Fishlist|J Aquatic|MADSHRIMP|SPRAY)/i.test(p.vendor) ? null : VEN[p.vendor] || (/deco/i.test(p.vendor) ? null : p.vendor); };
const cleanTitle = (t) => t.replace(EMO, '').replace(/##+([^#]*)##+/g, '($1)').replace(/\*+/g, '').replace(/\((popular|hot|best seller|new)[^)]*\)/ig, '').replace(/\bPOPULAR\b/g, '').replace(/\bWeekaqua\b/i, 'Week Aqua').replace(/\s+([,)])/g, '$1').replace(/\(\s+/g, '(').replace(/\s+/g, ' ').replace(/[\s\-–|]+$/, '').trim();

const promoSet = new Set(promo);
const byH = new Map(all.map((p) => [p.handle, p]));
const mergeOf = new Map(); for (const m of RULES.merge) for (const [c, h] of Object.entries(m.members)) mergeOf.set(h, [m, c]);
const out = [], slugs = new Map(), map = {};
const build = (p) => {
  const isPlant = plantSet.has(p.handle), tagset = new Set(p.tags);
  if (!isPlant && (tagset.has('live-stock') || tagset.has('livestock'))) { rep.live++; return; }
  if (!isPlant && !/^(eo|cap)-/.test(p.handle) && !p.product_type && !reUnt.test(p.handle)) { rep.liveUntagged.push(p.title); return; }
  if (reBrand.test(p.title) || reBrand.test(p.vendor)) { rep.brand.push(p.title); return; }
  if (!p.images.length) { rep.noImage.push(p.title); return; }
  const nk = (t) => t.replace(/[()]/g, '').replace(/\s*[/+]\s*$/, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const bases = new Set(p.variants.map((v) => nk(v.title)));
  const vs = [];
  for (const v of p.variants) {
    if (!(+v.price > 0)) { rep.noPrice.push(p.title + (v.title === 'Default Title' ? '' : ' / ' + v.title)); continue; }
    const mm = v.title.match(/^(.*?)\s*\((\d)\)$/) || v.title.match(/^(.*(?:cm|W\)?))\s(\d)$/);
    if (mm && (bases.has(nk(mm[1])) || !/\)$/.test(v.title))) { rep.ambiguous.push([p.title, v.title, +v.price]); continue; }
    vs.push(v);
  }
  if (!vs.length) return;
  const x = { title: p.title, type: p.product_type, tags: tagset };
  if (isPlant) x.plant = plantInfo(p);
  x.tank = tankInfo(p);
  const c = classify(x), cat = CATS.find((k) => k.h === c);
  let slug = p.handle.replace(/^(eo|cap)-/, '').replace(/^copy-of-/, '').replace(/^(eo|cap)-/, '');
  if (slugs.has(slug)) slug += '-2';
  slugs.set(slug, 1); map[slug] = p.handle;
  const imgs = p.images.slice(0, 12).map((i) => [i.src.replace(/^https:\/\/cdn\.shopify\.com\/s\/files\//, ''), i.width, i.height]);
  const ov = FIT[p.handle] || {};
  const body = cleanHtml(p.body_html);
  if (reSup.test(body) || reSup.test(p.title)) rep.supplierText.push(p.title);
  const o = { s: slug, f: p.handle, t: isPlant ? plantName(p) : cleanTitle(p.title), c, u: subOf(cat, x), g: imgs, d: reSup.test(body) ? body.replace(new RegExp(reSup, 'gi'), '') : body };
  const b = isPlant ? null : brand(p); if (b) o.b = b;
  if (b && !isPlant) o.t = o.t.replace(new RegExp('^' + b.replace('.', '\\.') + '(?=[ :])', 'i'), b);
  if (x.plant) o.pl = x.plant;
  if (x.tank && c === 'aquariums-sets') { o.tk = { type: x.tank.type, inc: x.tank.inc }; if (x.tank.sizes.length) o.tk.z = x.tank.sizes.map(({ s, l, est, cm }) => [s, l, est ? 1 : 0, cm]); }
  o.v = vs.map((v) => {
    const r = { i: v.id, t: v.title === 'Default Title' ? '' : v.title.replace(/\s+/g, ' ').replace(/\s*[/+]$/, '').replace(/\) \d$/, ')').trim(), p: +v.price, a: v.available ? 1 : 0 };
    if (+v.compare_at_price > +v.price) r.w = +v.compare_at_price;
    const gi = v.featured_image ? p.images.findIndex((i) => i.id === v.featured_image.id) : -1; if (gi > 0 && gi < 12) r.g = gi;
    if (FITCATS.test(c)) { const k = { ...ov['*'], ...ov[v.title] }; if (k.l) r.l = k.l; if (k.cm) r.cm = k.cm; if (k.flow) r.fl = k.flow; if (k.ln) r.ln = k.ln; }
    if (c === 'lighting' && !r.cm && !r.ln && o.u !== 'brackets-shades') { const L = lightLen(v.title); if (L) r.ln = L; }
    if (o.tk && x.tank.sizes.length) { const z = matchSize(v, x.tank.sizes, p.variants.indexOf(v), p.variants.length); if (z) { r.z = x.tank.sizes.indexOf(z); } }
    if (/^(fish-food|water-care|substrate|marine)$/.test(c)) { const k = pack(v.title) || (vs.length === 1 ? pack(p.title) : null); if (k) r.k = k; }
    const g = ENR.gtin[v.id]; if (g) r.gt = g;
    return r;
  });
  if (promoSet.has(p.handle)) o.pr = 1;
  if (/delivery time is 5-7 days/i.test(p.body_html)) o.d7 = 1;
  o.ts = Date.parse(p.published_at || p.created_at) / 1000 | 0;
  for (const v of o.v) if (v.w && v.w / v.p > 2) rep.suspicious.push([o.t, v.t, v.p, v.w]);
  return o;
};
for (const p of all) {
  if (mergeOf.has(p.handle)) continue;
  const o = build(p); if (o) out.push(o);
}
for (const m of RULES.merge) {
  const parts = Object.entries(m.members).map(([col, h]) => [col, byH.has(h) ? build(byH.get(h)) : null]).filter((x) => x[1]);
  if (!parts.length) continue;
  const o = { ...parts[0][1], s: m.slug, t: m.title, f: null, m: 1, g: [], v: [] };
  for (const [col, q] of parts) {
    const off = o.g.length; o.g.push(...q.g.slice(0, 4));
    for (const v of q.v) { const t = v.t.replace(new RegExp(`\\b${col}\\b( super)?`, 'i'), '').replace(/^[\s-]+|[\s-]+$/g, '').replace(/ {2,}/g, ' '); o.v.push({ ...v, t: [col, /^\d$/.test(t) ? t + ' Litres' : t].filter(Boolean).join(', '), g: off + Math.min(v.g || 0, q.g.length - 1, 3), f: q.f }); }
    delete map[q.s];
  }
  map[m.slug] = Object.values(m.members); out.push(o); rep.merged.push(m.title);
}
for (const o of out) if (o.pl && !plants.includes(o.f)) rep.plantsAdded.push(o.t);
out.sort((a, b) => b.ts - a.ts || a.s.localeCompare(b.s));
fs.mkdirSync(path.join(ROOT, 'src/data'), { recursive: true });
const stamp = new Date().toISOString().slice(0, 10);
const js = JSON.stringify({ updated: stamp, promo: RULES.promo && { title: RULES.promo.title, pct: RULES.promo.pct, min: RULES.promo.min, ends: RULES.promo.ends }, products: out });
fs.writeFileSync(path.join(ROOT, 'src/data/catalog.js'), `// Generated by scripts/refresh-data.mjs. Do not edit.\nexport default JSON.parse(${JSON.stringify(js).replace(/\u2028|\u2029/g, ' ')});\n`);
fs.writeFileSync(path.join(ROOT, 'data/handle-map.json'), JSON.stringify(map, null, 1));
const li = (a) => a.length ? a.map((x) => '- ' + (Array.isArray(x) ? x.join(' | ') : x)).join('\n') : '- none';
const nv = out.reduce((s, p) => s + p.v.length, 0), ng = out.reduce((s, p) => s + p.v.filter((v) => v.gt).length, 0);
const amb = {}; for (const [t, v, pr] of rep.ambiguous) (amb[t] ||= []).push(`${v} S$${pr}`);
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports/data-report.md'), `# Data report, ${stamp}

Generated by \`scripts/refresh-data.mjs\`. Source: public Fishlist product feed (${all.length} products). Nothing was changed in Shopify.

Shown on the site: **${out.length} products, ${nv} variants** (${out.filter((p) => p.pl).length} live plants).

| Category | Products |
|---|---|
${CATS.map((c) => `| ${c.t} | ${out.filter((p) => p.c === c.h).length} |`).join('\n')}

## Left out

Live animals (tagged live-stock on Fishlist): ${rep.live} products.

Not tagged as live animals on Fishlist, but not recognisable as equipment, so left out:
${li(rep.liveUntagged)}

No photo:
${li(rep.noImage)}

Zero or missing price:
${li(rep.noPrice)}

Excluded brands (API, APT / The 2Hr Aquarist, ADA, Seachem):
${li(rep.brand)}

## Variants hidden because the name does not say what they are

Fishlist lists these as "Black (2)", "Black (3)" and so on, at different prices. The plain variant stays on sale. ${rep.ambiguous.length} variants in ${Object.keys(amb).length} products:
${li(Object.entries(amb).map(([k, v]) => `${k}: ${v.join('; ')}`))}

## Prices to check

"Before" price more than twice the current price:
${li(rep.suspicious.map(([t, v, p, w]) => `${t}${v ? ' / ' + v : ''}: S$${p}, before S$${w}`))}

Variants with a "before" price: ${out.reduce((s, p) => s + p.v.filter((v) => v.w).length, 0)} of ${nv}; on ${out.reduce((s, p) => s + p.v.filter((v) => v.w && Math.abs(v.w / v.p - 1.2) < 0.005).length, 0)} of them it is exactly 1.2 times the price.

## GTIN and MPN

Valid GTIN: ${ng} of ${nv} variants. The rest have no barcode in Shopify or one that fails the check digit, so the site gives no GTIN or MPN for them.

## Live plants found outside the aquatic-plants collection and included
${li(rep.plantsAdded)}

## Colour versions merged into one product
${li(rep.merged)}
`);
console.log(out.length, 'products', nv, 'variants', (js.length / 1e6).toFixed(2) + ' MB', 'gtin', ng, 'ambiguous', rep.ambiguous.length, 'supplierText', rep.supplierText.length);
