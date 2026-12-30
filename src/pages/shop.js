// Search, tank finder, comparison, all categories, cart shell.
import { pic, tint } from './featured.js';
import { P, CATS, SITE, bySlug, catBy, count, search, nearCats, esc, img, money, nf, best, inStock, purl, fitVol, fitLen, sizeQuery, sizeText, tanksNear, comparable, facts, sizeOf, tankSizes, range, delivery, unitPrice, priceLabel, src } from '../lib.js';
import { page, crumbs, crumbLd } from '../layout.js';
import { listing, parse, card, qs } from '../listing.js';
import { fish } from '../fish.js';
import TEXT from '../content/categories.js';
export function searchPage(sp) {
  const q = (sp.get('q') || '').trim().slice(0, 80), base = q ? search(q) : [], f = parse(sp), cr = [['Search']];
  const near = nearCats(q);
  const L = base.length ? listing({ base, f, path: '/search', q, keepOrder: true }) : null;
  return page({ title: q ? `Search: ${q} | ${SITE.name}` : `Search | ${SITE.name}`, desc: 'Search aquarium equipment and live plants at AquariumShop.sg.', path: '/search', noindex: true, q, cls: 'lh',
    body: `${crumbs(cr)}<div class="w">${base.length ? '' : '<div class="fz"><div>'}<h1>${q ? `Results for “${esc(q)}”` : 'Search'}</h1>${base.length ? '' : `<p style="margin:10px 0">${q ? 'We found no product for this search. Check the spelling, or start from one of these categories.' : 'Type a product, brand or tank size in the search field above, or start from a category.'}</p></div>${fish('lens', { w: 176, eager: true })}</div><div class="rows"><div class="g">${near.map(([h, t]) => { const p = P.find((p) => (p.c === h || p.u === h) && inStock(p) && p.g.length); return p ? `<a href="/collections/${h}">${img(p.g[0], { sizes: '72px', w: [80, 160] })}<span><b>${esc(t)}</b><br><span class="mut">${count(h)} products</span></span><span></span></a>` : ''; }).join('')}</div></div>${/\b(fish|shrimp|betta|guppy|tetra|snail|goldfish|koi)\b/i.test(q) ? `<p style="margin-top:16px">Live fish and shrimp are sold at <a class="lk" href="${SITE.fishlist}">fishlist.com.sg</a>.</p>` : ''}`}</div>${L ? L.html : ''}` });
}
export function suggest(q) {
  q = q.trim().slice(0, 80); if (q.length < 2) return { p: [], c: [] };
  const z = sizeQuery(q); if (z) return { p: [], c: [{ t: `Tanks about ${sizeText(z)}`, u: tanksNear(z) }] };
  return { p: search(q).slice(0, 6).map((p) => ({ t: p.t, u: purl(p), p: priceLabel(p) + (inStock(p) ? '' : ', sold out'), i: p.g[0] ? src(p.g[0], 100) : '' })), c: nearCats(q).slice(0, 2).map(([h, t]) => ({ t, u: '/collections/' + h })) };
}
export function find(sp) {
  const f = parse(sp), vol = f.vol, len = f.len;
  const sec = (t, note, l, more) => l.length ? `<section class="sec w"><h2>${t}</h2><p style="margin-top:6px">${note}</p><ul class="its">${l.slice(0, 4).map((x) => card(x)).join('')}</ul><a class="lk" href="${more}">View all ${l.length}</a></section>` : '';
  const pick = (fn, vf, key) => P.filter(fn).map((p) => ({ p, vs: p.v.filter((v) => v.a && vf(v)) })).filter((x) => x.vs.length).sort((a, b) => key(a) - key(b));
  const kv = (x) => Math.min(...x.vs.map((v) => v.l ? v.l[1] : 9e9));
  let out = '';
  if (vol) {
    const v = (v) => fitVol(v, vol);
    out += sec(`Filters for ${nf(vol)} L`, `Rated by the maker for your volume, closest size first. As a guide, look for a flow of ${nf(vol * 4)} to ${nf(vol * 6)} L/h.`, pick((p) => p.c === 'filters-media' && p.u !== 'uv-clarifiers', v, kv), `/collections/filters-media?vol=${vol}&stock=1`)
      + sec(`Cooling and heating for ${nf(vol)} L`, 'Chillers and heaters whose stated tank size covers yours.', pick((p) => p.c === 'heating-cooling', v, kv), `/collections/heating-cooling?vol=${vol}&stock=1`)
      + sec(`Pumps for ${nf(vol)} L`, 'Air pumps and water pumps with a stated tank size.', pick((p) => p.c === 'pumps-air', v, kv), `/collections/pumps-air?vol=${vol}&stock=1`)
      + sec(`Tanks close to ${nf(vol)} L`, 'Within 20% of your volume.', P.filter((p) => p.tk?.z).map((p) => ({ p, vs: tankSizes(p).filter((z) => Math.abs(z.l - vol) <= vol * .2).flatMap((z) => z.vs).filter((v) => v.a) })).filter((x) => x.vs.length), `/collections/aquariums-sets?vmin=${Math.round(vol * .8)}&vmax=${Math.round(vol * 1.2)}&stock=1`);
  }
  if (len) {
    const k = (x) => Math.min(...x.vs.map((v) => v.ln ? Math.abs((v.ln[0] + v.ln[1]) / 2 - len) : v.cm ? Math.abs(v.cm[1] - len) : 999));
    out += sec(`Lights for a ${nf(len)} cm tank`, 'Fixture length or stated tank length within 5 cm.', pick((p) => p.c === 'lighting' && p.u !== 'brackets-shades', (v) => fitLen(v, len), k), `/collections/lighting?len=${len}&stock=1`)
      + sec(`Filters for a ${nf(len)} cm tank`, 'Filters whose maker states a tank length.', pick((p) => p.c === 'filters-media', (v) => v.cm && fitLen(v, len), k), `/collections/filters-media?len=${len}&stock=1`);
  }
  const ask = vol && !len ? '<div class="w"><p class="note">Lights are chosen by tank length. Add the length above to see lights that fit.</p></div>' : len && !vol ? '<div class="w"><p class="note">Most filters, heaters and chillers are rated by volume. Add the volume above to see them. For a rectangular tank, multiply length × width × height in cm and divide by 1,000.</p></div>' : '';
  const cr = [['Find what fits']];
  return page({ title: `Equipment that fits ${[vol && nf(vol) + ' L', len && nf(len) + ' cm'].filter(Boolean).join(', ') || 'your tank'} | ${SITE.name}`, desc: 'Enter your tank volume or length and see filters, lights, heaters and chillers that fit.', path: '/find', noindex: true, cls: 'lh',
    body: `${crumbs(cr)}<div class="w"><h1>${vol || len ? `Equipment for ${[vol && `a ${nf(vol)} L`, len && `${vol ? '' : 'a '}${nf(len)} cm`].filter(Boolean).join(', ')} tank` : 'Find equipment that fits your tank'}</h1><form action="/find" style="margin-top:14px"><div class="fr"><label class="num"><span class="vh">Tank volume in litres</span><input name="vol" inputmode="decimal" placeholder="Volume" value="${vol || ''}">L</label><label class="num"><span class="vh">Tank length in centimetres</span><input name="len" inputmode="decimal" placeholder="Length" value="${len || ''}">cm</label><button class="btn b2">Show</button></div></form></div>${ask}${out || (vol || len ? '<div class="w"><p class="note">No product states a match for this size. Check the number, or ask us at ' + SITE.email + '.</p></div>' : '')}` });
}
export function compare(sp) {
  const l = [...new Set(sp.getAll('p').flatMap((x) => x.split(',')))].map((s) => bySlug.get(s)).filter((p) => p && comparable(p)), c = l[0]?.c, ps = l.filter((p) => p.c === c).slice(0, 4);
  const uniq = (a) => [...new Set(a.filter(Boolean))].join('<br>') || '–';
  const lines = (p, fn) => p.v.length > 1 ? uniq(p.v.map((v) => { const x = fn(v); return x ? `${esc(v.t)}: ${x}` : ''; })) : fn(p.v[0]) || '–';
  const rows = [['Price', (p) => `<span class="pri">${priceLabel(p)}</span>`], ['Availability', (p) => inStock(p) ? (p.v.every((v) => v.a) ? 'In stock' : `In stock: ${p.v.filter((v) => v.a).map((v) => esc(v.t)).join(', ')}`) : 'Sold out'], ['Brand', (p) => esc(p.b || '–')]];
  if (c === 'aquariums-sets') rows.push(['Type', (p) => esc(p.tk?.type?.join(', ') || '–')], ['Volume', (p) => uniq((p.tk?.z || []).map((z) => `${z[2] ? 'about ' : ''}${nf(z[1])} L`))], ['L × W × H', (p) => uniq((p.tk?.z || []).map((z) => esc(z[0])))], ['Included', (p) => esc(p.tk?.inc?.join(', ') || '–')]);
  if (c === 'filters-media') rows.push(['Suitable volume', (p) => lines(p, (v) => v.l ? range(v.l, 'L') : '')], ['Tank length', (p) => lines(p, (v) => v.cm ? range(v.cm, 'cm') : '')], ['Max flow', (p) => lines(p, (v) => v.fl ? nf(v.fl) + ' L/h' : '')]);
  if (c === 'lighting') rows.push(['Light length', (p) => lines(p, (v) => v.ln ? range(v.ln, 'cm') : '')], ['For tank length', (p) => lines(p, (v) => v.cm ? range(v.cm, 'cm') : '')]);
  rows.push(['Prices', (p) => p.v.length > 1 ? p.v.map((v) => `${esc(v.t)}: ${money(v.p)}`).join('<br>') : '–'], ['Delivery', (p) => delivery(p)]);
  const show = rows.filter(([, fn]) => ps.some((p) => fn(p) !== '–'));
  const cr = [...(c ? [[catBy.get(c).t, `/collections/${c}`]] : []), ['Compare']];
  return page({ title: `Compare products | ${SITE.name}`, desc: 'Compare 2 to 4 tanks, filters or lights side by side.', path: '/compare', noindex: true, cls: 'lh',
    body: `${crumbs(cr)}<div class="w"><h1>Compare ${c ? catBy.get(c).t.toLowerCase() : 'products'}</h1>${ps.length >= 2 ? `<div class="tw" tabindex="0" role="region" aria-label="Comparison" style="margin-top:16px"><table class="cm"><thead><tr><td></td>${ps.map((p) => `<th scope="col">${img(p.g[0], { sizes: '120px', w: [120, 240] })}<a class="lk" href="${purl(p)}">${esc(p.t)}</a></th>`).join('')}</tr></thead><tbody>${show.map(([t, fn]) => `<tr><th scope="row">${t}</th>${ps.map((p) => `<td>${fn(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><a class="btn b3" style="margin-top:20px" href="/collections/${c}">Back to ${catBy.get(c).t.toLowerCase()}</a> <button class="lk nojs-hide" style="border:0;background:none" data-cmpx>Clear comparison</button>` : `<p style="margin:12px 0">Choose 2 to 4 products of the same kind. Tick “Compare” in one of these lists.</p>${['aquariums-sets', 'filters-media', 'lighting'].map((h) => `<a class="lk" style="margin-right:20px" href="/collections/${h}">${catBy.get(h).t}</a>`).join('')}`}</div>` });
}
export function allCats() {
  const path = '/collections', cr = [['All categories']];
  return page({ title: `All categories | ${SITE.name}`, desc: 'All aquarium categories at AquariumShop.sg: tanks, filters, lighting, live plants, substrate, water care, fish food and accessories.', path, ld: [crumbLd(cr, path)], cls: 'lh',
    body: `${crumbs(cr)}<div class="w"><h1>All categories</h1><div class="gd">${CATS.map((c) => `<section style="padding-top:28px"><div class="ch ${tint(c.h)}">${pic(c.h, '120px')}<div><h2 style="font-size:20px"><a class="lk" style="font-weight:700" href="/collections/${c.h}">${esc(c.t)}</a></h2><p class="mut">${count(c.h)} products</p></div></div>${c.subs.length ? `<p>${c.subs.filter(([h]) => count(h)).map(([h, t]) => `<a class="lk" style="margin-right:18px;font-weight:400" href="/collections/${h}">${esc(t)}</a>`).join('')}</p>` : ''}</section>`).join('')}</div></div>` });
}
export const cartPage = () => page({ title: `Your cart | ${SITE.name}`, desc: 'Your cart at AquariumShop.sg.', path: '/cart', noindex: true, body: `<div class="w" style="padding-top:24px"><h1>Your cart</h1><div id="cart" aria-live="polite" style="min-height:420px;margin-top:12px"><noscript><p>The cart needs JavaScript. You can also order by email: ${SITE.email}</p></noscript><p class="nojs-hide">Loading your cart and checking prices…</p></div></div>` });
