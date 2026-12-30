// Cart: reads live price and stock from Fishlist, renders the cart and builds the checkout link. Places no order.
import { fish } from './fish.js';
import { SITE, PROMO, byVar, esc, img, money, purl, br, delivery, promoOn } from './lib.js';
const LIVE_MAX = 20, r2 = (n) => Math.round(n * 100) / 100;
// Workers send no user-agent, and Shopify answers 403 without one.
async function liveProduct(handle) {
  const r = await fetch(`${SITE.checkoutHost}/products/${handle}.js`, { headers: { accept: 'application/json', 'user-agent': 'AquariumShop.sg cart check' }, cf: { cacheTtl: 60, cacheEverything: true }, signal: AbortSignal.timeout(5000) });
  if (r.status === 404) return new Map();
  if (!r.ok) throw new Error('live ' + r.status);
  return new Map((await r.json()).variants.map((v) => [String(v.id), { p: v.price / 100, w: v.compare_at_price > v.price ? v.compare_at_price / 100 : 0, a: v.available ? 1 : 0 }]));
}
// Returns { id: {p,w,a} } for every id we could check, and `missed` for ids we could not.
export async function live(ids) {
  const byH = new Map(), out = {}, missed = [];
  for (const id of ids) { const x = byVar.get(id); if (!x) continue; const h = x[1].f || x[0].f; if (!byH.has(h)) byH.set(h, []); byH.get(h).push(id); }
  await Promise.all([...byH].map(async ([h, l], i) => {
    if (i >= LIVE_MAX) return missed.push(...l);
    try { const m = await liveProduct(h); for (const id of l) out[id] = m.get(id) || { p: byVar.get(id)[1].p, w: 0, a: 0 }; } catch { missed.push(...l); }
  }));
  return { out, missed };
}
const CLICK = ['gclid', 'gbraid', 'wbraid', 'fbclid'];
export async function cart(body) {
  const want = new Map(); let gone = 0;
  for (const [i, q] of (Array.isArray(body?.items) ? body.items : []).slice(0, 60)) { const id = String(i), n = Math.min(99, Math.max(1, parseInt(q) || 1)); if (byVar.has(id)) want.set(id, n); else gone++; }
  if (!want.size) return { html: `<div class="fz"><div><p>Your cart is empty.${gone ? ' A product you had here is no longer sold.' : ''}</p><p class="act" style="margin-top:16px"><a class="btn" href="/collections">Shop by category</a><a class="btn b3" href="/build">Build your tank</a></p></div>${fish('sad', { w: 200, eager: true })}</div>`, n: 0, items: [], url: null, sig: '' };
  const { out, missed } = await live([...want.keys()]);
  const L = [...want].map(([id, q]) => { const [p, v] = byVar.get(id), x = out[id] || { p: v.p, w: v.w || 0, a: v.a }; return { id, q, p, v, ...{ price: x.p, was: x.w, ok: x.a, changed: x.p !== v.p } }; });
  const buy = L.filter((l) => l.ok), sub = r2(buy.reduce((s, l) => s + l.price * l.q, 0));
  const ent = promoOn() ? r2(buy.filter((l) => l.p.pr).reduce((s, l) => s + l.price * l.q, 0)) : 0;
  const disc = PROMO && ent >= PROMO.min ? r2(ent * PROMO.pct / 100) : 0, net = r2(sub - disc);
  const ship = !buy.length ? 0 : net >= SITE.freeFrom ? 0 : SITE.shipping, total = r2(net + ship), miss = r2(SITE.freeFrom - net);
  const at = body?.attr || {}, u = new URLSearchParams({ utm_source: 'aquariumshop', utm_medium: 'referral', utm_campaign: SITE.preview ? 'preview' : 'cart' });
  for (const k of CLICK) if (typeof at[k] === 'string' && /^[\w.-]{1,400}$/.test(at[k])) u.set(k, at[k]);
  const url = buy.length ? `${SITE.checkoutHost}/cart/${buy.map((l) => `${l.id}:${l.q}`).join(',')}?${u}` : null;
  const kinds = new Set(buy.map((l) => l.p.pl ? 'plant' : 'dry')), slow = buy.some((l) => l.p.d7);
  const row = (l) => `<li>${img(l.p.g[l.v.g ?? 0], { sizes: '80px', w: [80, 160, 240] })}<div><a href="${purl(l.p, l.p.v.length > 1 ? l.v : null)}"><b>${esc(l.p.t)}</b></a>${l.v.t ? `<p class="mut">${esc(l.v.t)}</p>` : ''}<p>${l.ok ? `<span class="pri">${money(l.price)}</span>${l.was ? ` <s class="was">${money(l.was)}</s>` : ''}` : '<b>Sold out. Not included in the total.</b>'}</p>${l.ok ? `<p class="mut">Delivery: ${delivery(l.p).toLowerCase()}</p>` : ''}<div class="row">${l.ok ? `<div class="q"><button type="button" data-q="${l.id}" data-d="-1" aria-label="One fewer ${esc(l.p.t)}"${l.q < 2 ? ' disabled' : ''}>−</button><input type="number" min="1" max="99" value="${l.q}" data-qi="${l.id}" inputmode="numeric" aria-label="Quantity of ${esc(l.p.t)}"><button type="button" data-q="${l.id}" data-d="1" aria-label="One more ${esc(l.p.t)}">+</button></div>` : '<span></span>'}<button type="button" class="rm" data-rm="${l.id}">Remove<span class="vh"> ${esc(l.p.t)}</span></button>${l.ok ? `<b class="pri">${money(l.price * l.q)}</b>` : ''}</div></div></li>`;
  const html = `<div class="cart"><div>${gone ? '<p class="note">A product you had here is no longer sold, so we removed it.</p>' : ''}<ul class="cl">${L.map(row).join('')}</ul><a class="lk" href="/collections">Continue shopping</a></div>
<div><div class="note" style="margin-top:16px">${!buy.length ? '<p>Nothing in the cart can be ordered now.</p>' : miss > 0 ? `<p><b>${money(miss)} to free delivery</b></p><div class="prog"><i style="width:${Math.min(100, Math.round(net / SITE.freeFrom * 100))}%"></i></div>` : `<div class="act" style="align-items:center">${fish('box', { w: 72, eager: true })}<p><b>Your delivery is free.</b></p></div>`}</div>
<table class="sum" style="margin-top:8px"><tbody><tr><th>Products</th><td class="r">${money(sub)}</td></tr>${disc ? `<tr><th>New Year, New Tank, ${PROMO.pct}% off</th><td class="r">−${money(disc)}</td></tr>` : ''}<tr><th>Delivery in Singapore</th><td class="r">${ship ? money(ship) : buy.length ? 'Free' : '–'}</td></tr><tr class="t"><th>Total</th><td class="r">${money(total)}</td></tr></tbody></table>
${missed.length ? '<p class="note" style="margin:0 0 12px">We could not reach Fishlist to check live prices and stock. The figures are from our last update; the checkout shows the final ones.</p>' : ''}<p class="msg" role="status" data-cm></p>
<button type="button" class="btn full" data-go${url ? '' : ' disabled'}>Go to checkout</button><p style="margin-top:12px">You’ll pay securely on fishlist.com.sg, our sister store. Same company, same delivery.</p>${ent && !disc && ent >= PROMO.min * .6 ? `<p class="mut" style="margin-top:10px">Items in the New Year offer: ${money(ent)}. From ${money(PROMO.min)} you get ${PROMO.pct}% off them, until 14 January 2027.</p>` : ''}
<h2 style="font-size:18px;margin-top:24px">Delivery and returns</h2><ul style="padding-left:20px;margin:8px 0">${kinds.has('dry') ? `<li>Equipment: delivered within 48 hours. Return it unused in original packaging within ${br('changeMind')} days. Opened food and treatments, and tanks that have held water, only if faulty.</li>` : ''}${kinds.has('plant') ? `<li>Live plants: ${slow ? 'delivered in 5–7 days' : 'delivered within 48 hours'}. If they arrive damaged, send photos within ${br('plants')}. No change-of-mind returns.</li>` : ''}</ul><a class="lk" href="/policies/refund-policy">Returns policy</a></div></div>
${buy.length ? `<div class="stick pb"><div class="w"><span><b class="pri" style="font-size:18px">${money(total)}</b><br><span class="mut">${ship ? 'with delivery' : 'free delivery'}</span></span><button type="button" class="btn" data-go>Go to checkout</button></div></div>` : ''}`;
  return { html, n: L.reduce((s, l) => s + l.q, 0), items: L.map((l) => [l.id, l.q]), url, sig: `${total}|${buy.map((l) => `${l.id}:${l.q}:${l.price}`).join()}`, total, subtotal: sub, discount: disc, shipping: ship, live: !missed.length };
}
