import { P, SITE, PROMO, catBy, subBy, esc, ic, img, src, money, nf, best, inStock, priceLabel, unitPrice, delivery, range, fitText, sizeOf, tankSizes, fitVol, fitLen, purl, returnsShort, promoOn, comparable, facts } from '../lib.js';
import { page, crumbs, crumbLd } from '../layout.js';
import OWN from '../content/products.js';
const COL = /^(black|white|grey|gray|brown|pink|purple|green|blue|red|yellow|orange|gold|silver|clear|transparent|(dark|light) (wood|oak|grey|brown)|moon|stone)$/i;
const plain = (h) => h.replace(/<\/(p|li|h3|tr|td|th)>/g, ' ').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const cut = (s, n) => s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:.–-]+$/, '') + '…';
export const summary = (p) => { const o = OWN[p.s]; return o ? `${o.w} ${o.v}` : plain(p.d); };
const metaDesc = (p) => { const f = facts(p).slice(0, 2).map(([a, b]) => `${a}: ${b}`).join('. '); return cut(`${p.t}${f ? '. ' + f : ''}. ${priceLabel(p).replace(/^f/, 'F')}. ${OWN[p.s] ? OWN[p.s].w : plain(p.d)}`, 158); };

export function offer(p, v) {
  return { '@type': 'Offer', url: SITE.origin + purl(p, p.v.length > 1 ? v : null), priceCurrency: 'SGD', price: v.p.toFixed(2), availability: `https://schema.org/${v.a ? 'InStock' : 'OutOfStock'}`, itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: SITE.company },
    shippingDetails: { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: v.p >= SITE.freeFrom ? 0 : SITE.shipping, currency: 'SGD' }, shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'SG' }, deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: { '@type': 'QuantitativeValue', minValue: p.d7 ? 4 : 0, maxValue: p.d7 ? 5 : 1, unitCode: 'DAY' }, transitTime: { '@type': 'QuantitativeValue', minValue: p.d7 ? 1 : 0, maxValue: p.d7 ? 2 : 1, unitCode: 'DAY' } } },
    ...(SITE.returnsConfirmed ? { hasMerchantReturnPolicy: returnLd(p) } : {}) };
}
import { RETURNS } from '../config.js';
const returnLd = (p) => p.pl ? { '@type': 'MerchantReturnPolicy', applicableCountry: 'SG', returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted' } : { '@type': 'MerchantReturnPolicy', applicableCountry: 'SG', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: +RETURNS.changeMind, returnMethod: 'https://schema.org/ReturnByMail', returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility' };
export function productLd(p) {
  const common = { description: cut(summary(p), 600) || p.t, ...(p.b ? { brand: { '@type': 'Brand', name: p.b } } : {}), category: catBy.get(p.c).t };
  const im = (v) => p.g.length ? src(p.g[v?.g ?? 0], 1000) : undefined;
  if (p.v.length === 1) return { '@type': 'Product', '@id': SITE.origin + purl(p) + '#product', name: p.t, url: SITE.origin + purl(p), image: p.g.slice(0, 5).map((g) => src(g, 1000)), sku: String(p.v[0].i), ...common, ...(p.v[0].gt ? { gtin: p.v[0].gt } : {}), offers: offer(p, p.v[0]) };
  const col = p.v.every((v) => COL.test(v.t));
  return { '@type': 'ProductGroup', '@id': SITE.origin + purl(p) + '#product', name: p.t, url: SITE.origin + purl(p), productGroupID: p.s, variesBy: [`https://schema.org/${col ? 'color' : 'size'}`], ...common, image: p.g.slice(0, 5).map((g) => src(g, 1000)),
    hasVariant: p.v.map((v) => ({ '@type': 'Product', name: `${p.t}, ${v.t}`, sku: String(v.i), image: im(v), [col ? 'color' : 'size']: v.t, ...(v.gt ? { gtin: v.gt } : {}), offers: offer(p, v) })) };
}
// ---- accessories that match by data ----
// Spare parts count as compatible only when their name carries the model name (BioMaster, FiltoSmart, XB310 …)
const GENERIC = /^(filters?|external|internal|canister|hang|back|corner|sponge|aquarium|aquariums|series|spare|parts?|water|pump|clarifier|media|power|powerful|silent|system|tank|light|black|white|replacement|with|top|overhead|professional|efficient|adjustable|freshwater|marine|biological|mechanical|quiet|flow|clear|surface|skimmer|bottom|undergravel|stage|premium|multi|function|biosponge|tube|cylinder|overflow|anti|brush|brushed|double|single|sponges)$/;
const squash = (s) => s.toLowerCase().replace(/bio[\s-]+/g, 'bio');
const models = (p) => squash(p.t).split(/[^a-z0-9]+/).filter((w) => w.length >= (/\d/.test(w) ? 4 : 5) && !GENERIC.test(w) && !/^\d+(l|lh|cm|ml|w)$/.test(w) && w !== (p.b || '').toLowerCase());
const partFor = (p) => { const m = models(p); return (x) => p.b && x.b === p.b && ['filter-media', 'spare-parts-accessories'].includes(x.u) && models(x).some((w) => m.includes(w)); };
function related(p) {
  const pick = (fn, n = 3) => P.filter((x) => x !== p && x.g.length && inStock(x) && fn(x)).slice(0, n), sets = [];
  const add = (t, l, q = '') => l.length && sets.push([t, l, q]);
  const z = tankSizes(p), one = z.length === 1 ? z[0] : null;
  if (p.tk) {
    if (one) {
      const near = (cat, u) => P.filter((x) => x.c === cat && (!u || u.includes(x.u)) && x.v.some((v) => v.a && fitVol(v, one.l))).map((x) => ({ x, v: x.v.filter((v) => v.a && fitVol(v, one.l)).sort((a, b) => a.l[1] - b.l[1])[0] })).sort((a, b) => a.v.l[1] - b.v.l[1]).slice(0, 3);
      if (!p.tk.inc?.includes('Filter')) add(`Filters for ${nf(one.l)} L`, near('filters-media', ['canister-filters', 'hang-on-filters', 'internal-sponge-filters']), `/collections/filters-media?vol=${one.l}`);
      if (!p.tk.inc?.includes('Light')) add(`Lights for a ${nf(one.cm)} cm tank`, P.filter((x) => x.c === 'lighting' && x.u !== 'brackets-shades').flatMap((x) => { const v = x.v.find((v) => v.a && fitLen(v, one.cm)); return v ? [{ x, v }] : []; }).slice(0, 3), `/collections/lighting?len=${one.cm}`);
      add(`Chillers and heaters for ${nf(one.l)} L`, near('heating-cooling', ['chillers', 'heaters']), `/collections/heating-cooling?vol=${one.l}`);
    }
    if (!sets.length) add('Substrate and water conditioner', [...pick((x) => x.u === 'planted-soil', 2), ...pick((x) => x.u === 'conditioners-bacteria', 1)]);
  } else if (p.u === 'filter-media' || p.u === 'spare-parts-accessories') add('More filter media', pick((x) => x.u === p.u && (!p.b || x.b === p.b)));
  else if (p.c === 'filters-media') { add('Parts for this series, check your model', pick(partFor(p))); if (!sets.length) add('Filter media', pick((x) => x.u === 'filter-media')); if (/biomaster/i.test(p.t)) add('Heater that fits inside the filter', pick((x) => /heatup/i.test(x.t), 1)); }
  else if (p.c === 'lighting') { add('Brackets and shades', pick((x) => x.u === 'brackets-shades' && p.b && x.b === p.b)); if (!sets.length) add('Timers', pick((x) => x.u === 'electrical' && /timer/i.test(x.t))); }
  else if (p.pl) { const hard = p.pl.place.some((x) => /Epiphyte|Moss/.test(x)); add(hard ? 'Wood and rock to attach it to' : p.pl.place.includes('Floating') ? 'More floating plants' : 'Soil and root fertiliser', hard ? pick((x) => x.u === 'driftwood-rock') : p.pl.place.includes('Floating') ? pick((x) => x.u === 'floating-plants') : [...pick((x) => x.u === 'planted-soil', 2), ...pick((x) => x.u === 'root-additives', 1)]); }
  else if (p.c === 'co2-systems') add('More CO2 parts', pick((x) => x.c === p.c));
  if (!sets.length) add(`More in ${(subBy.get(p.u) || catBy.get(p.c)).t.toLowerCase()}`, pick((x) => p.u ? x.u === p.u : x.c === p.c));
  return sets.map(([t, l, q]) => `<section class="sec w rows"><h2 style="margin-bottom:8px">${esc(t)}</h2><div class="g">${l.map((r) => { const x = r.x || r, v = r.x && r.v; return `<a href="${purl(x, v && x.v.length > 1 ? v : null)}">${img(x.g[v?.g ?? 0], { sizes: '72px', w: [80, 160, 240] })}<span><b>${esc(x.t)}</b>${v?.t && x.v.length > 1 ? `<br><span class="mut">${esc(v.t)}</span>` : ''}<br><span class="pri">${v ? money(v.p) : priceLabel(x)}</span></span>${ic.next}</a>`; }).join('')}</div>${q ? `<a class="lk" href="${q}">View all</a>` : ''}</section>`).join('');
}
export function product(p, sp) {
  const c = catBy.get(p.c), s = subBy.get(p.u), o = OWN[p.s], many = p.v.length > 1;
  const v = p.v.find((x) => String(x.i) === sp.get('variant')) || best(p), path = purl(p);
  const cr = [[c.t, `/collections/${c.h}`], ...(s ? [[s.t, `/collections/${s.h}`]] : []), [p.t]];
  const col = many && p.v.every((x) => COL.test(x.t));
  const gi = v.g ?? 0, g = p.g.length ? [p.g[gi], ...p.g.filter((_, i) => i !== gi)] : [];
  const free = v.p >= SITE.freeFrom;
  const spec = [];
  if (p.b) spec.push(['Brand', esc(p.b)]);
  if (p.tk) { const z = tankSizes(p); if (z.length === 1) spec.push(['Volume', `${z[0].est ? 'about ' : ''}${nf(z[0].l)} L${z[0].est ? ' <span class="mut">(calculated from the outer size)</span>' : ''}`], ['Size, L × W × H', esc(z[0].label)]); if (p.tk.type?.length) spec.push(['Type', esc(p.tk.type.join(', '))]); if (p.tk.inc?.length) spec.push(['Included', esc(p.tk.inc.join(', '))]); }
  if (p.pl) for (const [a, b] of [['Placement', p.pl.place.join(', ')], ['Difficulty', p.pl.care], ['Light', [].concat(p.pl.light || []).join(' to ')], ['Added CO2', p.pl.co2], ['Form', p.pl.form]]) if (b) spec.push([a, esc(b)]);
  const same = (k) => new Set(p.v.map((x) => JSON.stringify(x[k]))).size === 1;
  if (p.v[0].l && same('l')) spec.push(['Suitable volume', range(v.l, 'L')]); if (p.v[0].cm && same('cm')) spec.push(['Suitable tank length', range(v.cm, 'cm')]); if (p.v[0].ln && same('ln')) spec.push(['Light length', range(v.ln, 'cm')]); if (p.v[0].fl && same('fl')) spec.push(['Maximum flow', `${nf(v.fl)} L/h`]);
  if (!many && v.k) spec.push(['Pack size', `${v.k[0] >= 1000 ? nf(v.k[0] / 1000) + (v.k[1] === 'ml' ? ' L' : ' kg') : nf(v.k[0]) + ' ' + v.k[1]}`]);
  // size table
  const cols = []; if (many) { if (p.v.some((x) => x.l) && !same('l')) cols.push(['Suitable volume', (x) => x.l ? range(x.l, 'L') : '–']); if (p.v.some((x) => x.cm) && !same('cm')) cols.push(['Tank length', (x) => x.cm ? range(x.cm, 'cm') : '–']); if (p.v.some((x) => x.ln) && !same('ln')) cols.push(['Light length', (x) => x.ln ? range(x.ln, 'cm') : '–']); if (p.v.some((x) => x.fl) && !same('fl')) cols.push(['Max flow', (x) => x.fl ? nf(x.fl) + ' L/h' : '–']); if (p.tk?.z?.length > 1) cols.push(['Volume', (x) => { const z = sizeOf(p, x); return z ? `${z[2] ? 'about ' : ''}${nf(z[1])} L` : '–'; }], ['L × W × H', (x) => sizeOf(p, x)?.[0] || '–'], ...(p.v.some((x) => (sizeOf(p, x)?.[1] || 0) >= 10) && !['terrariums-paludariums', 'breeding-isolation-boxes'].includes(p.u) ? [['Equipment', (x) => { const z = sizeOf(p, x); return z?.[1] >= 10 ? `<a class="lk tl" href="/find?vol=${z[1]}&amp;len=${z[3]}">What fits<span class="vh"> ${esc(z[0])}</span></a>` : '–'; }]] : [])); if (p.v.some((x) => unitPrice(p, x)) && !same('k')) cols.push(['Unit price', (x) => unitPrice(p, x) || '–']); }
  const table = cols.length ? `<section class="sec w"><h2>${cols.some((x) => /Suitable|Tank|Light/.test(x[0])) ? 'Which size fits your tank?' : 'Sizes and prices'}</h2><div class="tw" tabindex="0" role="region" aria-label="Sizes"><table style="margin-top:8px"><thead><tr><th>Version</th>${cols.map((x) => `<th>${x[0]}</th>`).join('')}<th class="r">Price</th></tr></thead><tbody>${p.v.map((x) => `<tr><th>${esc(x.t)}</th>${cols.map((k) => `<td>${k[1](x)}</td>`).join('')}<td class="r pri">${money(x.p)}</td></tr>`).join('')}</tbody></table></div>${p.tk?.z?.some((z) => z[2]) ? '<p class="mut" style="margin-top:10px">“About” means we calculated the volume from the outer size, because the maker does not state it.</p>' : cols.some((x) => x[0] === 'Suitable volume') ? '<p class="mut" style="margin-top:10px">Suitable volume is the maker’s figure.</p>' : ''}</section>` : '';
  const js = p.v.map((x) => ({ i: x.i, t: x.t, p: x.p, w: x.w || 0, a: x.a, g: x.g ?? 0, u: unitPrice(p, x) }));
  const vb = many ? `<div class="vs" role="group" aria-labelledby="vl"><p id="vl"><b>${col ? 'Colour' : 'Version'}:</b> <span data-vn>${esc(v.t)}</span></p><div class="vg">${p.v.map((x) => `<a href="${purl(p, x)}" rel="nofollow" data-v="${x.i}"${x === v ? ' aria-current="true"' : ''}${x.a ? '' : ' class="so"'}><b>${esc(x.t)}</b><span>${x.a ? '' : 'Sold out, '}${fitText(x) ? esc(fitText(x)) + ', ' : ''}${money(x.p)}</span></a>`).join('')}</div></div>` : '';
  const promo = p.pr && promoOn() && v.p >= 100 ? `<tr><th>Offer</th><td>${PROMO.pct}% off when items in the New Year offer reach ${money(PROMO.min).replace('.00', '')}. Ends 14 January 2027. Shown in the cart.</td></tr>` : '';
  const desc = o ? `<section class="sec w"><div class="grid2"><div class="tx"><h2 style="margin:0">Who it suits</h2><p>${esc(o.w)}</p><p>${esc(o.v)}</p></div><div class="tx"><h2>What’s in the box</h2><ul>${o.b.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div></section>` : '';
  const gal = g.length ? `<div><div class="gal${g.length === 1 ? ' one' : ''}"${g.length > 1 ? ' tabindex="0"' : ''} role="group" aria-label="Product photos">${g.slice(0, 8).map((x, i) => `<div id="ph${i}">${img(x, { w: [400, 600, 800, 1100], sizes: '(min-width:1000px) 620px, 300px', alt: i ? `${p.t}, photo ${i + 1}` : p.t, eager: !i })}</div>`).join('')}</div>${g.length > 1 ? `<div class="th">${g.slice(0, 8).map((x, i) => `<a href="#ph${i}" aria-label="Show photo ${i + 1}">${img(x, { w: [80, 160], sizes: '64px' })}</a>`).join('')}</div>` : ''}</div>` : '<div></div>';
  return page({
    title: `${cut(p.tt || p.t, 68)} | ${SITE.name}`, desc: metaDesc(p), path, at: p.u || p.c, cat: p.c, cls: 'p', ld: [crumbLd(cr, path), productLd(p)],
    body: `${crumbs(cr)}<div class="w top">${gal}<div class="inf">${p.b ? `<p class="mut" style="font-weight:600;margin-top:14px">${esc(p.b)}</p>` : ''}<h1 style="font-size:26px;margin-top:4px">${esc(p.t)}</h1>${vb}
<form class="af" data-kind="${p.pl ? 'plant' : 'dry'}"><p style="margin-top:18px"><span class="pri big" data-p>${money(v.p)}</span> <s class="was" data-w${v.w ? '' : ' hidden'}>${v.w ? money(v.w) : ''}</s> <span class="sl" data-sl${v.w ? '' : ' hidden'}>Sale</span></p><p class="mut" data-u>${unitPrice(p, v)}</p>
<p class="${v.a ? 'ok' : 'out'}" data-s>${v.a ? 'In stock' : 'Sold out'}</p><p data-tot${v.a ? '' : ' hidden'}>${free ? 'Free delivery on this order' : `${money(v.p + SITE.shipping)} with S$10 delivery`}</p>
<div class="buy"><div class="q"><button type="button" data-d="-1" aria-label="One fewer">−</button><input name="qty" type="number" min="1" max="99" value="1" inputmode="numeric" aria-label="Quantity"><button type="button" data-d="1" aria-label="One more">+</button></div><button class="btn" data-add${v.a ? '' : ' disabled'}>${v.a ? 'Add to cart' : 'Sold out'}</button></div><p class="msg" role="status" data-m></p><noscript><p class="note">The cart needs JavaScript. You can also order by email: ${SITE.email}</p></noscript></form>
<table class="facts"><tbody><tr><th>Delivery</th><td>${delivery(p)} in Singapore. S$10, free from S$100.</td></tr><tr><th>Returns</th><td>${returnsShort(p)} <a class="lk tl" href="/policies/refund-policy">Returns policy</a></td></tr><tr><th>Payment</th><td>You’ll pay securely on fishlist.com.sg, our sister store.</td></tr>${promo}</tbody></table>${comparable(p) ? `<label class="cmp"><input type="checkbox" class="cb1" value="${p.s}" data-c="${p.c}">Compare with other ${p.c === 'lighting' ? 'lights' : p.c === 'filters-media' ? 'filters' : 'tanks'}</label><a class="lk" href="/compare" data-cl hidden>Open comparison</a>` : ''}</div></div>
${desc}${table}${spec.length > (p.b && table ? 1 : 0) ? `<section class="sec w"><h2>Specifications</h2><table class="facts" style="margin-top:8px;max-width:760px"><tbody>${spec.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</tbody></table></section>` : ''}
${p.d ? `<section class="sec w"><h2>${o ? 'From the maker' : 'Description'}</h2><div class="desc">${p.d}</div></section>` : ''}${related(p)}
<div class="stick pb"><div class="w"><span><b class="pri" style="font-size:18px" data-p>${money(v.p)}</b><br><span class="mut nm" data-vn>${esc(v.t || p.t)}</span></span><button class="btn" data-add2${v.a ? '' : ' disabled'}>${v.a ? 'Add to cart' : 'Sold out'}</button></div></div>
<script type="application/json" id="vd">${JSON.stringify({ cur: v.i, s: p.s, im: p.g.some((_, i) => p.v.some((x) => x.g === i)) ? p.g.map((x) => src(x, 800)) : 0, v: js }).replace(/</g, '\\u003c')}</script>`,
  });
}
