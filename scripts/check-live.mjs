// Compares 20 random products (5 of them plants) with fishlist.com.sg. NODE_USE_ENV_PROXY=1 node scripts/check-live.mjs
import { P, UPDATED, money } from '../src/lib.js';
const pick = (a, n) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1]);
const l = [...pick(P.filter((p) => p.f && !p.pl), 15), ...pick(P.filter((p) => p.f && p.pl), 5)]; let bad = 0, vars = 0;
const rows = await Promise.all(l.map(async (p) => {
  const r = await fetch(`https://fishlist.com.sg/products/${p.f}.js`); if (!r.ok) { bad++; return `DIFF ${p.s}: ${r.status}`; }
  const m = new Map((await r.json()).variants.map((v) => [v.id, v])), d = [];
  for (const v of p.v) { vars++; const x = m.get(v.i); if (!x) d.push(`${v.t}: gone`); else { if (x.price / 100 !== v.p) d.push(`${v.t}: ${v.p} here, ${x.price / 100} live`); if (+x.available !== v.a) d.push(`${v.t}: stock ${v.a} here, ${+x.available} live`); if ((x.compare_at_price > x.price ? x.compare_at_price / 100 : 0) !== (v.w || 0)) d.push(`${v.t}: was-price ${v.w || 0} here, ${x.compare_at_price / 100} live`); } }
  if (d.length) bad++; return `${d.length ? 'DIFF' : 'same'} ${p.pl ? 'plant ' : ''}${p.s} (${p.v.length}, ${money(p.v[0].p)}) ${d.join('; ')}`;
}));
console.log(rows.join('\n')); console.log(`Catalogue of ${UPDATED}: ${l.length - bad} of ${l.length} products match, ${vars} variants compared`);
