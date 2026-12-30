// Checks the tank builder: every part offered for every tank must fit it. node scripts/check-build.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import app from '../src/index.js';
import { byVar } from '../src/lib.js';
import { ask, getTank, parts, tanks, cutSize } from '../src/builder.js';
const pub = fileURLToPath(new URL('../public', import.meta.url)), err = [], E = (m) => err.push(m);
const ids = tanks().map((t) => t.id);
for (const [l, w, h] of [[20, 20, 20], [30, 20, 25], [45, 30, 30], [60, 30, 36], [75, 40, 45], [90, 45, 45], [100, 50, 50], [120, 50, 60], [150, 60, 60], [200, 60, 60], [250, 100, 100]]) ids.push(`own:${l}x${w}x${h}`);
let n = 0; const groups = {};
for (const id of ids) {
  const t = getTank(id), [L, W, H] = t.d, keys = new Set();
  for (const x of parts(t)) {
    n++; groups[x.g] = (groups[x.g] || 0) + 1; const [p, v] = byVar.get(x.id), at = `${id} ${L}x${W}x${H} ${t.l} L: ${x.n} (${v.t || ''})`;
    if (!v.a) E(`${at} is sold out`); if (keys.has(x.k)) E(`${at} key used twice`); keys.add(x.k); if (x.p !== v.p) E(`${at} price`);
    if (/(^|[^a-z0-9])(eo-|cap-)|east ocean|capricorn/i.test(JSON.stringify(x))) E(`${at} supplier trace`);
    if (/marine|reef/i.test(p.t)) E(`${at} is for marine tanks`);
    if (x.g === 'filter' && (t.inc.includes('Filter') || !(v.l ? t.l >= v.l[0] && t.l <= v.l[1] : v.cm && L >= v.cm[0] - 3 && L <= v.cm[1]))) E(`${at} filter range ${v.l || v.cm}`);
    if (x.g === 'light' && (t.inc.includes('Light') || !(v.cm ? L >= v.cm[0] - 3 && L <= v.cm[1] + 3 : v.ln && L >= v.ln[0] - 5 && L <= v.ln[1] + 5))) E(`${at} light range ${v.cm || v.ln}`);
    if (x.g === 'cool' && !(v.l && t.l >= v.l[0] && t.l <= v.l[1])) E(`${at} chiller range`);
    if (x.g === 'decor' && (x.len > L - 4 || x.h > H)) E(`${at} decoration ${x.len} long, ${x.h} high`);
    if (x.g === 'plant' && (x.w > L || x.h > H)) E(`${at} plant size`);
    if (x.g === 'base') { const lit = x.q * (v.k[1] === 'ml' ? v.k[0] / 1000 : v.k[0] / 1500), cm = lit * 1000 / L / W; if (cm < x.depth * .8) E(`${at} only ${cm.toFixed(1)} cm of substrate`); }
    if (x.cut && (!cutSize[x.s] || !fs.existsSync(`${pub}/img/cut/${x.s}.webp`))) E(`${at} picture missing`);
  }
}
// the assistant may only suggest or add parts from the same list
const Q = ['filter', 'canister filter', 'light under $100', 'easy plants', 'black soil and a castle', 'red plants without co2', 'driftwood', 'rock', 'chiller', 'co2 set', 'add a castle', 'add moss', 'what is missing', 'java fern', 'oase', 'white sand', 'plants that need co2', 'yes', 'second one', '', '<b>x</b>', 'a'.repeat(5000), '60 60 60', 'build it for $200'];
for (const id of ids) { const ok = new Map(parts(getTank(id)).map((x) => [x.k, x])); for (const q of Q) { const r = ask({ q, tank: id, keys: [], last: [...ok.keys()].slice(0, 2) }); if (!r.say || /undefined|NaN/.test(JSON.stringify(r))) E(`${id} "${q}": ${JSON.stringify(r).slice(0, 100)}`); for (const k of [...(r.opts || []).filter((o) => typeof o === 'string'), ...(r.add || [])]) if (!ok.has(k)) E(`${id} "${q}" suggests ${k}`); for (const k of r.add || []) if (ok.get(k)?.co) E(`${id} "${q}" adds a CO2 plant without CO2`); } }
for (const b of [null, [], 'x', { q: 5, keys: 'x', last: {} }, { tank: { a: 1 }, q: 'filter' }]) { const r = await app.fetch(new Request('https://t.test/api/ask', { method: 'POST', body: JSON.stringify(b) }), {}); if (r.status !== 200) E(`/api/ask ${JSON.stringify(b)}: ${r.status}`); }
for (const [u, s] of [['/api/build', 200], ['/api/build?tank=nope', 404], ['/api/build?tank=own:9999x1x1', 404], ['/api/build?tank=own:60x30x36:f', 200]]) { const r = await app.fetch(new Request('https://t.test' + u), {}); if (r.status !== s) E(`${u}: ${r.status}`); }
console.log(`${ids.length} tanks, ${n} parts checked: ${Object.entries(groups).map((x) => x.join(' ')).join(', ')}`);
console.log(`${err.length} errors`); console.log(err.slice(0, 30).join('\n')); process.exit(err.length ? 1 : 0);
