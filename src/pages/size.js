// Choosing a tank by size: the form, tanks by length, and tank + filter + light sets.
import { P, bySlug, esc, img, money, nf, inStock, purl, tankSizes, best } from '../lib.js';
import { getTank, tanks, parts } from '../builder.js';
const field = (f, k, t, u, ph) => `<label>${t}<span class="num"><input name="${k}" inputmode="decimal" autocomplete="off" value="${f[k] || ''}" placeholder="${ph}">${u}</span></label>`;
export const sizeForm = (f = {}, both = false) => `<form class="szf" action="/find">${both ? '<fieldset class="seg"><legend class="vh">What do you need?</legend><label><input type="radio" name="for" value="tank" checked>I need a tank</label><label><input type="radio" name="for" value="gear">I have a tank and need equipment</label></fieldset>' : '<input type="hidden" name="for" value="tank">'}<div class="sz" role="group" aria-label="Tank size">${field(f, 'l', 'Length', 'cm', '60')}${field(f, 'w', 'Width', 'cm', '30')}${field(f, 'h', 'Height', 'cm', '36')}${field(f, 'v', 'or volume', 'L', '65')}<button class="btn b2">Show tanks</button></div><p class="mut">Fill in what you know. One number is enough.</p></form>`;

const BANDS = [[0, 30, 'Up to 30 cm', 'aquabloom'], [30.1, 50, '31 to 50 cm', 'anubias-s-38'], [50.1, 70, '51 to 70 cm', 'anubias-a-398'], [70.1, 100, '71 to 100 cm', 'juwel-rio-180'], [100.1, 0, 'Over 100 cm', 'juwel-rio-300']];
export function byLength() {
  const T = P.filter((p) => p.c === 'aquariums-sets' && p.tk && inStock(p) && p.g.length && !['terrariums-paludariums', 'breeding-isolation-boxes'].includes(p.u));
  return `<section class="sec w"><h2>Aquariums by length</h2><ul class="len">${BANDS.map(([a, b, t, s]) => {
    const l = T.flatMap((p) => tankSizes(p).filter((z) => z.cm >= a && (!b || z.cm <= b)).map((z) => ({ p, z, v: z.vs.filter((v) => v.a).sort((x, y) => x.p - y.p)[0] }))).filter((x) => x.v); if (!l.length) return '';
    const vol = l.map((x) => x.z.l), pic = (l.find((x) => x.p.s.startsWith(s)) || l[0]).p;
    return `<li><a href="/collections/aquariums-sets?${a ? `lmin=${Math.ceil(a)}` : ''}${a && b ? '&amp;' : ''}${b ? `lmax=${b}` : ''}&amp;stock=1">${img(pic.g[0], { w: [200, 320, 480], sizes: '(min-width:1000px) 220px, 45vw' })}<b>${t}</b><span class="mut">${nf(Math.round(Math.min(...vol)) || 1)} to ${nf(Math.max(...vol))} L</span><span class="pri">from ${money(Math.min(...l.map((x) => x.v.p)))}</span></a></li>`;
  }).join('')}</ul></section>`;
}

// Our choice for three common sizes. Every line is checked against the fit rules; if a choice is sold out, the cheapest one that fits takes its place.
const SETS = [[[60, 30, 36], 'oase-ecoflow-60-100-150-200', 'pf-lux-t-series-top-light'], [[90, 45, 45], 'oase-filtosmart', 'frok-a1-led'], [[120, 50, 50], 'oase-biomaster2-new-faster-flow', 'week-aqua-m-series-pro-k-light-30-60cm-black']];
export const sets = () => SETS.map(([d, fs, ls]) => {
  const t = tanks().filter((t) => t.d.every((x, i) => x === d[i]) && !t.inc.includes('Filter') && !t.inc.includes('Light'))[0]; if (!t) return null; // tanks() is sorted by price
  const l = parts(getTank(t.id)), pick = (g, s) => l.find((x) => x.g === g && x.s === s) || l.filter((x) => x.g === g && x.vol !== 0).sort((a, b) => a.p - b.p)[0];
  const f = pick('filter', fs), li = pick('light', ls); return f && li ? { t, f, li, sum: t.v.p + f.p + li.p } : null;
}).filter(Boolean);
export function setsBlock() {
  const l = sets(); if (!l.length) return '';
  const row = (im, u, n, d, p) => `<li>${im}<span><a href="${esc(u)}"><b>${esc(n)}</b></a><br><span class="mut">${esc(d)}</span></span><span class="pri">${money(p)}</span></li>`;
  const pic = (x) => { const p = bySlug.get(x.s); return img(p.g[p.v.find((v) => String(v.i) === x.id)?.g ?? 0], { sizes: '64px', w: [80, 160] }); };
  return `<section class="sec w"><h2>Tank, filter and light that fit together</h2><p style="margin-top:6px">The filter suits the volume and the light suits the length, by the makers’ figures.</p><div class="sets">${l.map(({ t, f, li, sum }) => `<section><h3>${t.d.map((x) => nf(x)).join(' × ')} cm, ${t.est ? 'about ' : ''}${nf(t.l)} L</h3><ul class="list">${row(img(t.p.g[t.v.g ?? 0], { sizes: '64px', w: [80, 160] }), purl(t.p, t.p.v.length > 1 ? t.v : null), t.p.t, t.inc.length ? `Tank with ${t.inc.join(', ').toLowerCase()}` : 'Glass tank', t.v.p)}${row(pic(f), f.u, f.n, f.d, f.p)}${row(pic(li), li.u, li.n, li.d, li.p)}</ul><p class="tot"><span>Total${sum >= 100 ? ', free delivery' : ''}</span><span class="pri">${money(sum)}</span></p><div><button type="button" class="btn full nojs-hide" data-set="${t.id},${f.id},${li.id}">Add all three to cart</button><span class="vh" role="status"></span></div><a class="lk" href="/build?tank=${t.id}&amp;parts=${f.k},${li.k}">Change the filter or light</a></section>`).join('')}</div></section>`;
}
