import { SITE, bySlug, img, money, moneyShort, best, inStock, purl } from '../lib.js';
import { fish } from '../fish.js';
import { page, org } from '../layout.js';
import { builder } from './build.js';
import { offer, tasks, slider } from './featured.js';
import { sizeForm, byLength, setsBlock } from './size.js';
const HERO = 'anubias-a-398-tank-set';
export function home() {
  const h = bySlug.get(HERO), rio = [125, 180, 240, 300, 400].map((l) => [l, bySlug.get(`juwel-rio-${l}-litre-aquarium`)]).filter((x) => x[1]);
  const plants = ['microsorium-narrow-leaf-java-fern-easy-aquarium-plant-for-aquascaping', 'anubias-nana-live-aquarium-plant-on-coconut-husk-easy-care', 'live-weeping-moss-aquatic-plant-on-mesh-for-freshwater-aquarium-decor'].map((s) => bySlug.get(s)).filter((p) => p && inStock(p)), names = ['Narrow leaf Java fern', 'Anubias nana on coconut husk', 'Weeping moss on mesh'];
  const rp = bySlug.get('juwel-rio-180-litre-aquarium');
  return page({
    title: 'Aquariums, filters, lights and live plants in Singapore | AquariumShop.sg', desc: 'Aquarium equipment and live plants in Singapore. Choose a tank by length, width, height or volume. Delivery S$10, free from S$100. Fishlist’s sister store.', path: '/', build: true,
    preload: '<link rel="preload" as="image" href="/img/hero-782.webp" imagesrcset="/img/hero-480.webp 480w, /img/hero-782.webp 782w" imagesizes="(min-width:1000px) 680px, 100vw" fetchpriority="high">',
    ld: [org(), { '@type': 'WebSite', '@id': SITE.origin + '/#website', name: SITE.name, url: SITE.origin + '/', publisher: { '@id': SITE.origin + '/#store' }, potentialAction: { '@type': 'SearchAction', target: SITE.origin + '/search?q={search_term_string}', 'query-input': 'required name=search_term_string' } }],
    body: `<section class="find"><div class="w"><h2>Find a tank by size</h2>${sizeForm({}, true)}</div></section>
<section class="hero"><div><img src="/img/hero-782.webp" srcset="/img/hero-480.webp 480w, /img/hero-782.webp 782w" sizes="(min-width:1000px) 680px, 100vw" width="782" height="489" alt="Planted 37 litre Anubias A-398 aquarium on a wooden desk" fetchpriority="high"><p class="cap"><a class="lk tl" href="${purl(h)}">Anubias A-398</a>, 37 L with filter and light, <span class="pri">${money(best(h).p)}</span></p></div><div class="t"><h1>Aquariums, equipment and live plants in Singapore</h1><p>Delivery is S$10, or free when you spend S$100.</p><a class="btn" href="/collections/aquariums-sets">Shop aquariums</a><br><a class="lk" href="#build" style="margin-top:6px">Build your tank here</a></div></section>
${offer()}
${tasks()}
${slider()}
${byLength()}
${setsBlock()}
<section class="sec w"><div class="grid2 t"><div class="jr">${img(rp.g[4] || rp.g[0], { w: [400, 600, 800], sizes: '(min-width:1000px) 560px, 100vw', alt: 'Juwel Rio 180 aquarium on a light wood cabinet' })}</div><div><h2>Juwel Rio with cabinet</h2><p style="margin:8px 0 10px">Filter, heater and LED light are included. Delivery is free.</p><table><thead><tr><th>Volume</th><th>L × W × H</th><th class="r">Price from</th></tr></thead><tbody>${rio.map(([l, p]) => `<tr><th><a class="lk tl" href="${purl(p)}">${l} L</a></th><td>${p.tk.z[0][0]}</td><td class="pri r">${moneyShort(best(p).p)}</td></tr>`).join('')}</tbody></table><a class="lk" href="/collections/tanks-with-cabinet">View all tanks with cabinet</a></div></div></section>
${builder('h2')}
<section class="sec w"><h2>Live plants that grow without added CO2</h2><div class="pl f1">${plants.map((p, i) => `<a href="${purl(p)}"><span class="im">${img(p.g[0], { w: [360, 600, 900], sizes: i ? '(min-width:1000px) 300px, 50vw' : '(min-width:1000px) 600px, 100vw', alt: names[i] })}</span><span class="nm">${names[i]}</span><b class="pri">${money(best(p).p)}</b></a>`).join('')}</div><a class="lk" href="/collections/live-plants?co2=Not+needed">View plants without added CO2</a></section>
<section class="band"><div class="w grid2"><div><h2 style="margin-bottom:6px">Delivery in Singapore</h2><table class="facts"><tbody><tr><th>Equipment</th><td>Within 48 hours, with our own transport</td></tr><tr><th>Live plants</th><td>Most in 5–7 days, shown on each plant</td></tr><tr><th>Cost</th><td>S$10, free from S$100</td></tr><tr><th>Payment</th><td>On fishlist.com.sg, our sister store</td></tr></tbody></table></div><div class="ff fz"><div><h2>Looking for fish or shrimp?</h2><p style="margin:8px 0 4px">They are sold at Fishlist, our sister store.</p><a class="lk" href="${SITE.fishlist}">Go to fishlist.com.sg</a></div>${fish('lens', { w: 150 })}</div></div></section>`,
  });
}
