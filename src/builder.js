// Tank builder: which products fit a chosen tank, and the assistant that answers from the same data.
// Every rule lives here, on the server. The browser only shows what this file allows.
import { P, bySlug, inStock, fitVol, fitLen, money, nf, src, norm, search, dist, range, SITE } from './lib.js';
import CUT from './data/cutouts.js';

export const STEPS = [['tank', 'Tank'], ['filter', 'Filter'], ['light', 'Light'], ['base', 'Substrate'], ['decor', 'Wood and rock'], ['plant', 'Plants'], ['extra', 'Extras']];
const NEED = ['filter', 'light', 'base', 'decor', 'plant'];
const ONE = new Set(['filter', 'light', 'base', 'cool', 'co2', 'water']);

// ---- tanks ----
const NOT_FRESH = /marine|reef|turtle|terrapin|competition|triple|breeding|biorb|guppy plastic/i; // the builder plans freshwater tanks; a biOrb uses its own media instead of substrate
const box = (label) => { const m = String(label).match(/^([\d.]+) × ([\d.]+) × ([\d.]+) cm$/); return m ? m.slice(1).map(Number) : null; };
let TANKS;
export const tanks = () => TANKS ||= P.filter((p) => p.c === 'aquariums-sets' && p.tk?.z && p.g.length && !NOT_FRESH.test(p.t + ' ' + (p.o || '')) && !p.tk.inc?.includes('Sump') && !['terrariums-paludariums', 'breeding-isolation-boxes'].includes(p.u)).flatMap((p) => p.tk.z.map((z, i) => {
  const d = box(z[0]), v = p.v.filter((v) => v.a && (p.tk.z.length === 1 || v.z === i)).sort((a, b) => a.p - b.p)[0];
  if (!d || !v || z[1] < 12) return null;
  return { id: String(v.i), p, v, d, l: z[1], est: z[2], inc: p.tk.inc || [] };
})).filter(Boolean).sort((a, b) => a.v.p - b.v.p);
export const tankOut = (t) => ({ id: t.id, n: t.p ? t.p.t : 'Your own tank', d: t.d, l: t.l, est: t.est ? 1 : 0, inc: t.inc, ...(t.p ? { u: `/products/${t.p.s}?variant=${t.v.i}`, p: t.v.p, g: src(t.p.g[0], 240) } : {}) });
export function getTank(id) { // variant id, or "own:60x30x36" / "own:60x30x36:fl" when the filter (f) or light (l) is already there
  const m = String(id || '').match(/^own:(\d{1,3}(?:\.\d)?)x(\d{1,3}(?:\.\d)?)x(\d{1,3}(?:\.\d)?)(?::([fl]{1,2}))?$/);
  if (m) {
    const d = m.slice(1, 4).map(Number); if (d[0] < 15 || d[0] > 250 || d[1] < 10 || d[1] > 100 || d[2] < 10 || d[2] > 100) return null;
    return { id: m[0], d, l: Math.round(d[0] * d[1] * d[2] / 1000), est: 1, inc: [...(m[4]?.includes('f') ? ['Filter'] : []), ...(m[4]?.includes('l') ? ['Light'] : [])] };
  }
  return tanks().find((t) => t.id === String(id)) || null;
}

// ---- parts for one tank ----
const cms = (s) => { // sizes written in a name: "20 x 15 x 10cm" or "20-30cm"
  const b = s.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*cm/i); if (b) return { box: b.slice(1).map(Number) };
  const r = s.match(/(?:(\d+)\s*-\s*)?(\d+)\s*\)?\s*cm/i); return r ? { max: +r[2], min: +(r[1] || r[2]) } : null;
};
const kg = (s) => +(s.match(/(\d+(?:\.\d+)?)\s*kg/i)?.[1] || 0);
const kindOf = (p) => p.u === 'driftwood-rock' ? (/rock|bark|stone/i.test(p.t) ? 'rock' : 'wood') : 'deco';
const part = (g, p, v, x) => ({ k: x.key || p.s, g, id: String(v.i), s: p.s, n: x.n || p.t, d: x.d || '', p: v.p, q: x.q || 1, im: src(p.g[0], 240), u: `/products/${p.s}?variant=${v.i}`, ...x.o });
const cheap = (a, b) => a.p * a.q - b.p * b.q;
const FILT = { 'canister-filters': 'canister', 'hang-on-filters': 'hang', 'internal-sponge-filters': 'inner' };
const NOLIGHT = /bulb|bracket|kit|\bt5 led\b|novolux|marine|reef|actinic|blue only/i;
const WATER = ['jbl-biotopol-100ml', 'sl-aqua-water-stabilizer-250ml-500ml'];
const isWater = (p) => p.u === 'conditioners-bacteria' && (WATER.includes(p.s) || /^jbl biotopol(?! c)|water stabilizer|^aquaforest water conditioner/i.test(p.t));
const cache = new Map();
export function parts(t) {
  if (cache.has(t.id)) return cache.get(t.id);
  const [L, W, H] = t.d, out = [], has = (x) => t.inc.includes(x), S = P.filter((p) => inStock(p) && p.g.length);
  const vs = (p, fn) => p.v.filter((v) => v.a && fn(v));
  if (!has('Filter')) for (const p of S) if (FILT[p.u]) {
    // one size per filter: the smallest that covers the tank. Water volume counts first, tank length only where the maker gives nothing else.
    const v = vs(p, (v) => v.l ? fitVol(v, t.l) : v.cm ? fitLen(v, L) && L <= v.cm[1] : false).sort((a, b) => (a.l || a.cm)[1] - (b.l || b.cm)[1] || a.p - b.p)[0];
    if (v) out.push(part('filter', p, v, { d: `${v.l ? range(v.l, 'L') : range(v.cm, 'cm tank')}${v.fl ? `, ${nf(v.fl)} L/h` : ''}`, o: { kind: FILT[p.u], v: v.t, vol: v.l ? 1 : 0, top: (v.l || v.cm)[1] / (v.l ? t.l : L) } }));
  }
  if (!has('Light')) for (const p of S) if (p.c === 'lighting' && !['brackets-shades', 'marine-lights', 'submersible-lights'].includes(p.u) && !NOLIGHT.test(p.t)) {
    const v = vs(p, (v) => fitLen(v, L) && !NOLIGHT.test(v.t)).sort((a, b) => a.p - b.p)[0];
    if (v) out.push(part('light', p, v, { d: v.cm ? `for ${range(v.cm, 'cm tank')}` : `${range(v.ln, 'cm')} long`, o: { kind: p.u === 'clip-on-nano-lights' ? 'clip' : 'bar', v: v.t } }));
  }
  for (const p of S) if (['planted-soil', 'sand-gravel'].includes(p.u) && !/filter|pebbles/i.test(p.t)) {
    const soil = p.u === 'planted-soil', depth = soil ? 5 : 3, need = L * W * depth / 1000, by = new Map(); // litres
    for (const v of vs(p, (v) => v.k)) { // packs needed, cheapest way per colour
      const lit = v.k[1] === 'ml' ? v.k[0] / 1000 : v.k[0] / 1500, q = Math.ceil(need / lit - .15) || 1, col = (`${v.t} ${p.t}`.match(/black|brown|white|grey|red|orange|snow|dark|river|bright/i) || ['natural'])[0].toLowerCase();
      if (q > 15) continue; const o = by.get(col); if (!o || q * v.p < o.q * o.v.p) by.set(col, { v, q, col });
    }
    for (const { v, q, col } of by.values()) out.push(part('base', p, v, { key: `${p.s}~${col}`, q, n: by.size > 1 ? `${p.t}, ${col}` : p.t, d: `${q} × ${v.k[1] === 'ml' ? `${nf(v.k[0] / 1000)} L` : `${nf(v.k[0] / 1000)} kg`} for about ${depth} cm`, o: { kind: soil ? 'soil' : 'sand', col, depth } }));
  }
  for (const p of S) if (CUT[p.s] && !p.pl) {
    const k = kindOf(p), ok = [];
    for (const v of vs(p, () => true)) {
      const c = cms(v.t) || (p.v.length === 1 ? cms(p.t) : null), w = kg(v.t) || kg(p.t); if (!c && !w) continue;
      if (w > t.l / 5) continue; // 20 kg of rock is only offered from 100 L
      let len, high;
      if (c?.box && k === 'wood') { const a = [...c.box].sort((x, y) => y - x); if (a[0] > L - 4 || a[1] > Math.min(W - 2, H - 5)) continue; len = a[0]; } // makers do not say which side of a branch is up
      else if (c?.box) { const a = [...c.box.slice(0, 2)].sort((x, y) => y - x); if (a[0] > L - 4 || a[1] > W - 2 || c.box[2] > H - 5) continue; len = a[0]; high = c.box[2]; }
      else if (c) { if (c.max > Math.min(L - 4, k === 'wood' ? L * .75 : L * .5) || (k === 'rock' && c.max > W)) continue; len = k === 'rock' ? Math.min(L * .55, c.max * 2) : c.max; }
      else len = Math.min(L * .45, 26);
      const cw = CUT[p.s], hh = Math.min(H * .72, high || len * cw[1] / cw[0]);
      ok.push(part('decor', p, v, { key: p.v.length > 1 ? `${p.s}~${v.i}` : p.s, n: p.t, d: [p.v.length > 1 ? v.t : c?.box ? `${c.box.map((x) => nf(x)).join(' × ')} cm` : c ? `up to ${c.max} cm` : `${nf(w)} kg`].join(''), o: { kind: k, w: Math.round(hh * cw[0] / cw[1] * 10) / 10, h: Math.round(hh * 10) / 10, len, cut: 1 } }));
    }
    out.push(...ok.sort((a, b) => b.len - a.len).slice(0, 2));
  }
  for (const p of S) if (p.pl && CUT[p.s]) {
    const pl = p.pl.place, back = pl.length && pl.every((x) => x === 'Background'), v = vs(p, () => true).sort((a, b) => a.p - b.p)[0]; if (back && H < 28) continue;
    const kind = pl.includes('Moss') || /moss/i.test(p.t) ? 'moss' : pl.includes('Foreground') && !pl.includes('Background') ? 'front' : pl.includes('Epiphyte') ? 'epi' : pl.includes('Background') ? 'back' : 'mid';
    const cw = CUT[p.s], h = Math.min(H * .6, { moss: 8, front: 6, epi: 13, mid: 15, back: 26 }[kind]);
    out.push(part('plant', p, v, { d: [p.pl.care, p.pl.co2 === 'Needed' ? 'needs added CO2' : p.pl.co2 === 'Not needed' ? 'no added CO2' : '', kind === 'back' ? 'background' : kind === 'front' ? 'foreground' : ''].filter(Boolean).join(', '), o: { kind, h: Math.round(h * 10) / 10, w: Math.round(Math.min(h * cw[0] / cw[1], L * .45) * 10) / 10, cut: 1, co: p.pl.co2 === 'Needed' ? 1 : 0, easy: p.pl.care === 'Easy' ? 1 : 0, low: p.pl.light.includes('Low') ? 1 : 0, red: /\bred\b|rubra|pink|ludwigia inclinata|reineckii/i.test(p.t) ? 1 : 0 } }));
  }
  for (const p of S) {
    if (p.u === 'chillers') { const v = vs(p, (v) => fitVol(v, t.l)).sort((a, b) => a.l[1] - b.l[1])[0]; if (v) out.push(part('cool', p, v, { d: range(v.l, 'L'), o: { kind: 'chiller', v: v.t } })); }
    if (p.c === 'co2-systems' && /complete co2 system/i.test(p.t)) { const v = vs(p, () => true).sort((a, b) => a.p - b.p)[0]; if (v && !(t.l > 120 && /nano/i.test(p.t)) && !(t.l < 40 && !/nano/i.test(p.t))) out.push(part('co2', p, v, { d: `${v.t} cylinder`, o: { kind: 'co2' } })); }
    if (isWater(p)) { const v = vs(p, () => true).sort((a, b) => a.p - b.p)[0]; out.push(part('water', p, v, { d: v.t, o: { kind: 'bottle' } })); }
  }
  const ord = { filter: (a, b) => b.vol - a.vol || a.top - b.top || cheap(a, b), plant: (a, b) => b.easy - a.easy || a.co - b.co || /no added/.test(b.d) - /no added/.test(a.d) || cheap(a, b) };
  const r = ['filter', 'light', 'base', 'decor', 'plant', 'cool', 'co2', 'water'].flatMap((g) => out.filter((x) => x.g === g).sort(ord[g] || cheap));
  if (cache.size > 200) cache.clear(); cache.set(t.id, r); return r;
}
// how many decorations and plants the floor takes
export const room = (t) => ({ plants: Math.min(24, Math.max(3, Math.floor(t.d[0] * t.d[1] / 70))), decor: Math.round(t.d[0] * 1.1) });
export const buildData = (t) => ({ tank: tankOut(t), room: room(t), parts: parts(t) });
export const cutSize = CUT;

// ---- assistant ----
const G = [
  ['filter', /\b(filter|filters|filtration|canister|sponge|hob)\b/, 'filter'], ['light', /\b(light|lights|lighting|lamp|led)\b/, 'light'],
  ['base', /\b(substrate|soil|sand|gravel|ground)\b/, 'substrate'], ['wood', /\b(wood|driftwood|branch|branches|root|roots|bonsai)\b/, 'driftwood'], ['rock', /\b(rock|rocks|stone|stones|dragon)\b/, 'rock'],
  ['deco', /\b(decor|deco|decoration|decorations|ornament|ornaments|castle|house|cave|ship|buddha|robot|coral|statue)\b/, 'decoration'], ['plant', /\b(plant|plants|planted|moss|mosses|fern|ferns|anubias|carpet|bucephalandra|rotala|ludwigia|crypt|cryptocoryne|greenery)\b/, 'plants'],
  ['cool', /\b(chiller|chillers|cool|cooling|hot|cooler)\b/, 'cooling'], ['co2', /\bco2\b/, 'CO2'], ['water', /\b(conditioner|chlorine|dechlorinator|tap water)\b/, 'water conditioner'],
];
const WORDS = 'filter filters light lights substrate driftwood rock rocks stone decoration castle plant plants moss chiller conditioner gravel cooling cheap easy tank budget remove'.split(' ');
const fix = (q) => q.split(' ').map((w) => w.length < 5 || WORDS.includes(w) || /\d/.test(w) ? w : WORDS.find((x) => x.length > 4 && x[0] === w[0] && dist(w, x, 1) <= 1) || w).join(' ');
const GENERIC = /^(aquarium|aquatic|plants?|without|added|carpet|tanks?|light|black|white|brown|sands?|under|cheapest|easy|beginner|first|background|foreground|internal|external|medium|small|large|water|green)$/;
const inG = (x, g) => ['wood', 'rock', 'deco'].includes(g) ? x.g === 'decor' && x.kind === g : x.g === g;
const NAME = { filter: 'filter', light: 'light', base: 'substrate', decor: 'decoration', plant: 'plant', cool: 'chiller', co2: 'CO2 set', water: 'water conditioner' };
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const DIFF = { one: 0, first: 0, 1: 0, second: 1, two: 1, 2: 1, third: 2, three: 2, 3: 2, last: -1 };

function narrow(l, q) { // wishes that our data can answer
  const said = []; let r = l;
  for (const w of q.split(' ')) if (w.length > 4 && !WORDS.includes(w) && !GENERIC.test(w)) { const x = r.filter((y) => norm(y.n).split(' ').some((z) => z.startsWith(w))); if (x.length) r = x; } // words from a product name
  const cut = (re, fn, t) => { if (re.test(q)) { const x = r.filter(fn); if (x.length) { r = x; said.push(t); } } };
  cut(/\b(easy|beginner|simple|low maintenance|first)\b/, (x) => x.g !== 'plant' || x.easy, 'easy');
  cut(/\b(no|without|dont want|skip) (added )?co2\b/, (x) => !x.co, 'no added CO2');
  cut(/\blow light\b/, (x) => x.g !== 'plant' || x.low, 'low light');
  cut(/\bred\b/, (x) => (x.g !== 'plant' || x.red) && (x.g !== 'base' || x.col === 'red'), 'red');
  cut(/\b(moss|mosses)\b/, (x) => x.g !== 'plant' || x.kind === 'moss', 'moss'); cut(/\b(fern|ferns)\b/, (x) => x.g !== 'plant' || /fern/i.test(x.n), 'fern');
  cut(/\banubias\b/, (x) => x.g !== 'plant' || /anubias/i.test(x.n), 'Anubias'); cut(/\bcarpet\b|\bforeground\b/, (x) => x.g !== 'plant' || x.kind === 'front', 'foreground'); cut(/\bbackground\b|\btall\b/, (x) => x.g !== 'plant' || x.kind === 'back', 'background');
  for (const n of ['bucephalandra', 'rotala', 'ludwigia', 'crypt']) cut(new RegExp(`\\b${n}`), (x) => x.g !== 'plant' || x.n.toLowerCase().includes(n), n[0].toUpperCase() + n.slice(1));
  for (const c of ['black', 'white', 'brown', 'grey']) cut(new RegExp(`\\b${c}\\b`), (x) => x.g !== 'base' || x.col === c, c);
  cut(/\bsoil\b/, (x) => x.g !== 'base' || x.kind === 'soil', 'soil'); cut(/\b(sand|gravel)\b/, (x) => x.g !== 'base' || x.kind === 'sand', 'sand and gravel');
  cut(/\bcanister|external\b/, (x) => x.g !== 'filter' || x.kind === 'canister', 'canister'); cut(/\bhang|hob\b/, (x) => x.g !== 'filter' || x.kind === 'hang', 'hang-on'); cut(/\binternal|sponge|inside\b/, (x) => x.g !== 'filter' || x.kind === 'inner', 'internal');
  for (const w of ['castle', 'house', 'cave', 'ship', 'buddha', 'robot', 'coral', 'statue', 'dragon', 'bonsai', 'spider']) cut(new RegExp(`\\b${w}\\b`), (x) => x.g !== 'decor' || x.n.toLowerCase().includes(w), w);
  for (const b of new Set(l.map((x) => bySlug.get(x.s).b).filter(Boolean))) cut(new RegExp(`\\b${norm(b).replace(/[.]/g, '\\.')}\\b`), (x) => bySlug.get(x.s).b === b, b);
  if (/\b(cheap|cheapest|budget|affordable|low cost)\b/.test(q)) { r = [...r].sort(cheap); said.push('lowest price first'); }
  return { r, said };
}
const under = (q) => +(q.match(/(?:under|below|max|maximum|up to|less than|within|for|budget(?: of| is)?)\s*sgd\s*(\d{1,5})\b/)?.[1] || q.match(/(?:under|below|max|maximum|up to|less than|within|budget(?: of| is)?)\s*(\d{1,5})\b(?!\s*(?:l|cm|litres?|liters?)\b)/)?.[1] || q.match(/(\d{2,5})\s*(?:dollars|sgd|budget)\b/)?.[1] || 0);

export function ask({ q: raw, tank, keys, last } = {}) {
  const q = fix(norm(String(raw || '').slice(0, 300).replace(/[×]/g, 'x').replace(/s?\$\s*/gi, ' sgd '))), t = getTank(tank), all = t ? parts(t) : [], by = new Map(all.map((x) => [x.k, x]));
  const plan = (Array.isArray(keys) ? keys : []).slice(0, 60).map((k) => by.get(String(k))).filter(Boolean), seen = (Array.isArray(last) ? last : []).slice(0, 8).map(String), is = (re) => re.test(q), hasG = (g) => plan.some((x) => x.g === g);
  const co2 = hasG('co2'), okPl = (x) => !x.co || co2;
  if (!q) return { say: 'Tell me the size of your tank, or what you would like in it.' };
  const wants = G.filter(([, re]) => re.test(q)), max = under(q);

  // short replies to the last suggestion
  const pickNo = q.match(/^(?:yes|ok|okay|sure|please|add|take|choose|i ll take|ill take|i want|the|\s)*\b(one|first|second|third|last|1|2|3)\b(?: one| option| please)*$/), yes = /^(yes|yep|ok|okay|sure|add it|take it|i ll take it|ill take it|good|perfect|add this|this one)( please)?$/.test(q);
  if ((pickNo || yes) && seen.length) {
    const k = seen.at(pickNo ? DIFF[pickNo[1]] : 0), x = by.get(k); if (x) return addOne(x, plan, okPl, t);
    if (k && getTank(k)) return { say: 'Your tank is set. Now the parts: what would you like first, a filter or decoration?', tank: k };
  }
  if (is(/^(clear|reset|start over|start again|new tank)$/) || is(/\b(start over|clear (it|all|everything|the tank)|remove (all|everything))\b/)) return { say: 'Done. The sheet is blank again.', clear: 1 };
  if (is(/\b(remove|delete|take out|without the|get rid of)\b/) && plan.length) {
    const w = q.split(' ').filter((w) => w.length > 2 && !/^(remove|delete|take|out|the|all|get|rid|without|please)$/.test(w));
    let r = plan.filter((x) => w.some((y) => norm(x.n).split(' ').includes(y))); if (!r.length) r = plan.filter((x) => wants.some(([g]) => inG(x, g) || (g === 'deco' && x.g === 'decor')));
    if (!r.length) return { say: 'I could not find that in your plan. You can also use the Remove buttons in the list.' };
    return { say: `Removed: ${list([...new Set(r.map((x) => x.n))])}.`, remove: [...new Set(r.map((x) => x.k))] };
  }
  // the tank
  const dm = q.match(/(\d{2,3}(?:\.\d)?)\s*x\s*(\d{2,3}(?:\.\d)?)\s*x\s*(\d{2,3}(?:\.\d)?)/), vol = +(q.match(/(\d{1,4})\s*(?:l|litre|litres|liter|liters)\b/)?.[1] || 0), cm = dm ? 0 : +(q.match(/(\d{2,3})\s*cm\b/)?.[1] || 0), ft = +(q.match(/\b(\d)\s*(?:ft|feet|foot)\b/)?.[1] || 0);
  if (dm && is(/\b(my|own|have|got|existing)\b/)) { const id = `own:${dm[1]}x${dm[2]}x${dm[3]}`, o = getTank(id); return o ? { say: `Your tank is about ${o.l} L. From now on I only show parts that fit it.`, tank: id, wish: rest(wants) } : { say: 'I can plan tanks from 15 to 250 cm long. Please check the numbers: length × width × height in cm.' }; }
  const size = is(/\b(nano|tiny|very small)\b/) ? [12, 30] : is(/\bsmall\b/) ? [12, 60] : is(/\bmedium\b/) ? [60, 140] : is(/\b(large|big|huge)\b/) ? [140, 999] : null;
  const tankWord = is(/\b(tank|tanks|aquarium|aquariums|set|cabinet)\b/), sized = vol || cm || ft || dm || size;
  if ((sized && (!t || tankWord) && !(t && wants.length && !is(/\b(change|different|bigger|smaller|another|new)\b/))) || (!t && tankWord) || (tankWord && is(/\b(change|different|bigger|smaller|another|other|new)\b/)) || (!t && (wants.length || is(/\b(build|make|design|surprise|decorate)\b/)))) {
    let l = tanks(); const len = cm || ft * 30 || (dm ? +dm[1] : 0), said = [];
    if (vol) { l = [...l].sort((a, b) => Math.abs(a.l - vol) - Math.abs(b.l - vol) || a.v.p - b.v.p).filter((x) => Math.abs(x.l - vol) <= Math.max(8, vol * .3)); said.push(`near ${vol} L`); }
    if (len) { l = l.filter((x) => Math.abs(x.d[0] - len) <= 6); said.push(`about ${len} cm long`); }
    if (size && !vol && !len) { l = l.filter((x) => x.l >= size[0] && x.l < size[1]); said.push(size[1] > 900 ? `from ${size[0]} L` : `${size[0]} to ${size[1]} L`); }
    if (t && !sized) l = l.filter((x) => is(/bigger/) ? x.l > t.l * 1.15 && x.l < t.l * 2.5 : is(/smaller/) ? x.l < t.l * .85 : x.id !== t.id);
    if (is(/\bcabinet\b/)) { const c = l.filter((x) => x.inc.includes('Cabinet')); if (c.length) { l = c; said.push('with a cabinet'); } }
    if (is(/\b(beginner|first|easy|complete|set|kit)\b/)) { const c = l.filter((x) => x.inc.includes('Filter') && x.inc.includes('Light')); if (c.length) { l = c; said.push('with filter and light included'); } }
    if (max) { const c = l.filter((x) => x.v.p <= max); if (!c.length && l.length) return { say: `No tank ${said.join(', ')} costs ${money(max)} or less. The lowest price is ${money(Math.min(...l.map((x) => x.v.p)))}.`, tab: 'tank', opts: pickTanks(l, 1) }; l = c; said.push(`up to ${money(max)}`); }
    if (!l.length) return { say: `I have no tank ${said.join(', ')} in stock. Try another size, or enter the size of your own tank.`, tab: 'tank' };
    return { say: `${!t && wants.length && !sized && !tankWord ? 'Let’s start with the tank, so every part fits. ' : ''}${l.length === 1 ? 'One tank' : `${l.length} tanks`} ${said.length ? said.join(', ') : 'in stock'}. ${l.length > 1 ? 'These are good to start with:' : ''}`.trim(), tab: 'tank', opts: pickTanks(l, 3, vol || len), wish: rest(wants, is(/\b(build|make|design|surprise|decorate|complete)\b/)) };
  }
  // the whole plan
  if (is(/\b(total|how much|what does it cost|sum)\b/) && !wants.length) {
    const s = plan.reduce((a, x) => a + x.p * x.q, 0) + (t?.v ? t.v.p : 0); if (!s) return { say: 'Your plan is empty, so there is nothing to add up yet.' };
    return { say: `Your plan costs ${money(s)}. ${s >= SITE.freeFrom ? 'Delivery is free.' : `Delivery is ${money(SITE.shipping)}, or free from ${money(SITE.freeFrom)}.`}` };
  }
  if (t && is(/\b(surprise|build it|build me|build one|make it|design|decorate it|decorate my|fill it|finish|do it for me|complete it|everything|whole tank|rest)\b/)) return { say: 'I filled the empty places with parts that fit. Move or change anything you like.', auto: 1, ...(max ? { max } : {}) };
  if (is(/\b(next|missing|need|enough|complete|done|ready|what else)\b/) && !wants.length) {
    if (!t) return { say: 'First choose a tank. Its size decides which parts fit.', tab: 'tank' };
    const m = missing(t, plan); return m.length ? { say: `Still missing: ${list(m.map((g) => NAME[g]))}. Shall we start with the ${NAME[m[0]]}?`, tab: m[0], ...suggest(all.filter((x) => x.g === m[0] && okPl(x))) } : { say: 'Nothing is missing. You can add everything to the cart below the tank.' };
  }
  // questions with an answer in our guides
  if (is(/\b(cycle|cycling|how long|when can i|bacteria)\b/)) return { say: 'Let the filter run for four to six weeks before you add fish. Test the water during that time.', links: [['Water care guide', '/guides/aquarium-water-care-singapore']] };
  if (is(/\b(deliver|delivery|shipping|arrive)\b/)) return { say: 'Delivery in Singapore is S$10, or free from S$100. Equipment arrives within 48 hours, most plants in 5–7 days.', links: [['Delivery', '/pages/delivery']] };
  if (is(/\b(return|refund|warranty)\b/)) return { say: 'Equipment and live plants have different rules.', links: [['Returns policy', '/policies/refund-policy']] };
  if (is(/\b(fish|shrimp|shrimps|betta|guppy|guppies|tetra|snail|turtle)\b/) && !wants.length) return { say: 'I plan the tank and its equipment. Fish and shrimp are sold at Fishlist, our sister store. Ask them which animals suit your tank size.', links: [['Go to Fishlist', SITE.fishlist]] };
  if (is(/\bheater|heaters|heating\b/)) return { say: 'I do not size heaters, because the makers’ texts do not state a tank volume. You can see them all here.', links: [['Heaters', '/collections/heaters']] };
  if (is(/^(hi|hello|hey|good morning|good evening)\b/)) return { say: t ? 'Hello. What would you like to add: a filter, plants or decoration?' : 'Hello. How big should your tank be? You can write litres or centimetres.' };
  if (is(/\b(thanks|thank you|great|cool)\b/) && !wants.length) return { say: 'You’re welcome.' };
  if (is(/^(help|what can you do)/)) return { say: 'Try “60 L tank”, “easy plants”, “black soil”, “castle” or “build it for me”. I only suggest products that fit your tank.' };
  // parts
  if (wants.length && is(/\b(no|dont want|dont need|do not want|do not need|skip)\b(?! (added )?co2)/) && !is(/\bwithout\b/)) { const g = wants[0][0], h = ['wood', 'rock', 'deco'].includes(g) ? 'decor' : g, m = missing(t, plan).filter((x) => x !== h); return { say: `Fine, leave ${wants[0][2]} out. You can put the sheet in the cart without it.`, ...(m.length ? { tab: m[0] } : {}) }; }
  if (wants.length) {
    const inc = wants.filter(([g]) => (g === 'filter' && t.inc.includes('Filter')) || (g === 'light' && t.inc.includes('Light'))), w = wants.filter((x) => !inc.includes(x) && !(x[0] === 'co2' && /\b(no|without|dont want|skip) (added )?co2\b/.test(q)) && !(x[0] === 'light' && /\blow light\b/.test(q)) && !(x[0] === 'deco' && wants.some((y) => y[0] === 'rock' || y[0] === 'wood') && !/\b(castle|house|cave|ship|buddha|robot|coral|statue)\b/.test(q)));
    const note = inc.length ? `Your tank already includes a ${list(inc.map((x) => x[2]))}. ` : ''; if (!w.length) return { say: note + 'What else would you like?' };
    const out = [], none = []; let said = [];
    for (const [g, , n] of w) { let l = all.filter((x) => (inG(x, g) || (g === 'deco' && x.g === 'decor' && !all.some((y) => inG(y, 'deco')))) && (!max || x.p * x.q <= max)); const lock = l.filter(okPl); if (lock.length) l = lock; const c = narrow(l, q); if (g === 'plant' && c.r.length > 3 && !c.said.some((s) => ['moss', 'foreground', 'background'].includes(s))) { const ks = new Set(); c.r = [...c.r.filter((x) => !ks.has(x.kind) && ks.add(x.kind)), ...c.r]; } if (!c.r.length) none.push(n); else { said.push(...c.said); out.push(...c.r.slice(0, w.length > 1 ? 2 : 3)); } }
    if (!out.length) return { say: `${note}No ${list(none)}${max ? ` up to ${money(max)}` : ''} in stock fits ${t.d.map((x) => nf(x)).join(' × ')} cm. ${max ? 'Try a higher budget.' : 'I only show parts whose size is known.'}` };
    if (is(/^(please )?(add|put|include|i ll take|ill take|give me)\b/) && w.length === 1) { const r = addOne(out[0], plan, okPl, t); return { ...r, say: note + r.say, opts: out.slice(1).map((x) => x.k) }; }
    said = [...new Set(said)];
    return { say: `${note}${none.length ? `I have no ${list(none)} that fits this tank. ` : ''}${out.length === 1 ? 'This fits' : 'These fit'} your ${nf(t.l)} L tank${said.length ? ` (${said.join(', ')})` : ''}. ${out.some((x) => x.co) && !co2 ? 'Plants that need added CO2 require a CO2 set first. ' : ''}Drag one into the tank, or press Add.`, opts: out.map((x) => x.k), tab: out[0].g === 'cool' || out[0].g === 'co2' || out[0].g === 'water' ? 'extra' : out[0].g };
  }
  // a product by name
  if (max && t) { const l = all.filter((x) => !hasG(x.g) && okPl(x) && x.p * x.q <= max); const seenG = new Set(), r = l.filter((x) => !seenG.has(x.g) && seenG.add(x.g)).slice(0, 3); if (r.length) return { say: `These parts fit your tank and cost up to ${money(max)} each. If that is your budget for everything, write “build it for S$${max}”.`, opts: r.map((x) => x.k) }; }
  const f = search(q).slice(0, 12), hit = f.map((p) => all.find((x) => x.s === p.s)).filter(Boolean).slice(0, 3);
  if (hit.length && t) return is(/^(please )?(add|put)\b/) ? addOne(hit[0], plan, okPl, t) : { say: hit.length === 1 ? 'This one fits your tank:' : 'These fit your tank:', opts: hit.map((x) => x.k), tab: ['cool', 'co2', 'water'].includes(hit[0].g) ? 'extra' : hit[0].g };
  if (f.length) return { say: t ? `${f[0].t} is not in the planner for this tank: it does not fit, or its maker does not state a size. You can still open it.` : 'First choose a tank, then I can check what fits it. You can open the product here.', links: [[f[0].t, `/products/${f[0].s}`]], ...(t ? {} : { tab: 'tank' }) };
  return { say: 'I did not understand that. I can help with tanks, filters, lights, substrate, decoration and plants. For anything else, email us.', links: [['Contact', '/pages/contact']] };
}
const rest = (w, auto) => { const l = w.map((x) => x[2]); return auto ? 'build it for me' : l.length ? l.join(' and ') : undefined; };
const suggest = (l) => ({ opts: l.slice(0, 3).map((x) => x.k) });
const pickTanks = (l, n, near) => { const s = new Set(), r = l.filter((x) => !s.has(x.p.s) && s.add(x.p.s)); return (near ? r : [r[0], r[Math.floor(r.length / 2)], r.at(-1)].filter((x, i, a) => x && a.indexOf(x) === i)).slice(0, n).map((x) => tankOut(x)); };
export const missing = (t, plan) => NEED.filter((g) => !(g === 'filter' && t.inc.includes('Filter')) && !(g === 'light' && t.inc.includes('Light')) && !plan.some((x) => x.g === g) && parts(t).some((x) => x.g === g));
function addOne(x, plan, okPl, t) {
  if (!okPl(x)) return { say: `${x.n} needs added CO2. Add a CO2 set first, or choose a plant that grows without it.`, tab: 'extra', opts: parts(t).filter((y) => y.g === 'co2').slice(0, 2).map((y) => y.k) };
  const r = room(t); if (x.g === 'plant' && plan.filter((y) => y.g === 'plant').length >= r.plants) return { say: `This tank has room for about ${r.plants} plants, and you have reached that.` };
  if (x.g === 'decor' && plan.filter((y) => y.g === 'decor').reduce((a, y) => a + y.len, 0) + x.len > r.decor) return { say: 'There is no more room for decoration. Remove a piece first.' };
  const old = ONE.has(x.g) && plan.find((y) => y.g === x.g), m = missing(t, [...plan, x]);
  return { say: `${old && old.k !== x.k ? `${x.n} replaces ${old.n}.` : `${x.n} is in your tank.`} ${m.length ? `Next: ${NAME[m[0]]}.` : 'Your tank has everything it needs.'}`, add: [x.k], ...(m.length ? { tab: m[0] } : {}) };
}
