// Home page: what the shop offers, shop by task, and the slider with 30 products.
import { P, I, bySlug, count, esc, facts, ic, img, inStock, priceLabel, purl, best } from '../lib.js';
const S = {
  truck: I('<path d="M2 6h12v10H2zM14 10h4l4 3v3h-8z"/><circle cx="7" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>'),
  ruler: I('<path d="M2 8h20v8H2zM6 8v4M10 8v3M14 8v4M18 8v3"/>'),
  tag: I('<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.5" cy="7.5" r="1.2"/>'),
  mail: I('<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>'),
};
export function offer() {
  const have = new Set(P.filter(inStock).map((p) => p.b).filter(Boolean)), top = ['Juwel', 'Oase', 'JBL', 'biOrb'].filter((b) => have.has(b));
  const l = [[S.truck, 'Delivery within 48 hours', 'With our own transport. Most live plants take 5–7 days.'], [S.ruler, 'Equipment that fits', 'Filters and lights listed by the tank size their maker states.'], [S.tag, top.join(', '), `And ${have.size - top.length} more brands in stock.`], [S.mail, 'Not sure what to buy?', '<a class="lk tl" href="/pages/contact">Ask the Fishlist team</a>']];
  return `<section class="w" aria-label="Why shop here"><ul class="usp">${l.map(([i, t, d], n) => `<li><span class="ut u${n}">${i}</span><div><b>${t}</b><p>${d}</p></div></li>`).join('')}</ul></section>`;
}
// a real product photo on a flat tint for every task and main category; a sold out product still shows its category
export const PIC = { 'aquariums-sets': ['biorb-life-45-mcr-tank', 'aqua'], 'cabinets-stands': ['juwel-cabinet-sbx-rio', 'sand'], 'filters-media': ['oase-filtosmart', 'sky'], lighting: ['zetlight-f8-biotope-led-light-96w-freshwater', 'sun'], 'live-plants': ['dracaena-sanderiana', 'leaf'], substrate: ['jbl-sansibar-river-5kg', 'sand'], decoration: ['rqrq19013-coral-deco-2', 'coral'], 'co2-systems': ['tropica-carbon-nutrition-125-300ml', 'leaf'], 'pumps-air': ['sunsun-jvp-blue-wavemaker', 'sky'], 'heating-cooling': ['terrestrial-plane-t2-pro-chiller-45l-and-below', 'coral'], 'water-care': ['jbl-proaqua-test-ph-3-0-10-0', 'aqua'], 'fish-food': ['jbl-pronovo-dragon-stick-m-l', 'sun'], marine: ['aquaforest-hybrid-pro-salt-mix-7-5-22kg', 'sand'], accessories: ['magical-cleaning-rod-l', 'aqua'] };
export const pic = (h, sizes) => { const p = bySlug.get(PIC[h] && PIC[h][0]); return p && p.g.length ? img(p.g[0], { w: [200, 320, 480], sizes, alt: '' }) : ''; };
export const tint = (h) => 't-' + (PIC[h] ? PIC[h][1] : 'aqua');
const TASKS = [['all-in-one-tanks', 'Start your first aquarium', 'All-in-one tanks and kits', 'aquariums-sets'], ['filters-media', 'Keep the water clear', 'Canister, hang-on and internal filters'], ['lighting', 'Light your tank', 'LED for planted and marine tanks'], ['co2-systems', 'Help plants grow', 'CO2 sets, regulators, liquid carbon'], ['heating-cooling', 'Hold the temperature', 'Chillers, fans and heaters'], ['marine', 'Run a marine tank', 'Salt, supplements, coral food'], ['fish-food', 'Feed your fish', 'Tropical fish, goldfish, shrimp, turtles'], ['water-care', 'Test and treat water', 'Test kits, conditioners, medication']];
export const tasks = () => `<section class="sec w"><h2>Shop by task</h2><ul class="task">${TASKS.filter(([h]) => count(h)).map(([h, t, d, k = h]) => `<li><a class="${tint(k)}" href="/collections/${h}">${pic(k, '(min-width:1000px) 270px, 45vw')}<b>${t}</b><span>${d}</span><span class="mut">${count(h)} products</span></a></li>`).join('')}</ul><a class="lk" href="/collections">View all categories</a></section>`;

// 30 products, tanks and hardware mixed. A sold out one is replaced by another product of the same category.
export const PICK = `anubias-a-398-tank-set oase-biomaster2-new-faster-flow juwel-rio-180-litre-aquarium week-aqua-m-series-pro-k-light-30-60cm-black anubias-s-38-tank-set
dyt-mini-chiller-for-up-to-30l-no-installation-needed oase-styleline-125-black-set shiruba-xb310-canister-filter-960l-h ans-mastertank-flow-80-aquarium-tank frok-a1-led
anubias-al-tank-set professional-aquarium-co2-system-2l-aluminium-complete-kit ans-opticube-high-clarity-aquarium-tank-below-59cm-w-lid oase-filtosmart juwel-primo-110-tank-set-black
week-aqua-l1200-pro-light aquabloom-kit hailea-hc-series-chiller ans-aquacube-elate-b60-tank-filter-light oase-ecoflow-60-100-150-200
cade-reef-s2-900-black-white weekaqua-mag-max-led-plant-light biorb-flow-mcr-30l biostyle-75-115-180 jbl-safety-heater-stat-with-protective-basket-protemp-s-25-300
anubias-s-35-tank-set hailea-filter-rp-series zetlight-x9-led-light-66w-96w oase-optimax-300-water-pump shiruba-pf60-hang-on-filter-60l-h`.split(/\s+/);
const SPARE = ['aquariums-sets', 'filters-media', 'lighting'], NOT = /spare|filter-media|brackets|breeding|terrarium/;
export function featured() {
  const ok = (p) => p && inStock(p) && p.g.length, l = PICK.map((s) => bySlug.get(s)).filter(ok);
  for (const p of P) { if (l.length >= PICK.length) break; if (SPARE.includes(p.c) && !NOT.test(p.u || '') && ok(p) && !l.includes(p)) l.push(p); }
  return l;
}
export const slider = () => `<section class="sec w sld" aria-roledescription="carousel" aria-labelledby="fh"><div class="sh"><h2 id="fh">Featured products</h2><div class="sc3 nojs-hide"><button type="button" data-sp aria-label="Pause the slider">${I('<path d="M8 5v14M16 5v14"/>')}</button><button type="button" data-sb="-1" aria-label="Previous products">${I('<path d="M15 5l-7 7 7 7"/>')}</button><button type="button" data-sb="1" aria-label="Next products">${ic.next}</button></div></div><ul class="sl30">${featured().map((p) => {
  const one = p.v.length === 1, f = facts(p)[0], v = best(p);
  return `<li><a class="pc" href="${purl(p)}">${img(p.g[0], { w: [200, 320, 480], sizes: '(min-width:1000px) 220px, 170px' })}<b>${esc(p.t)}</b>${f ? `<span class="mut">${f[0]}: ${esc(f[1])}</span>` : ''}<span class="pri">${priceLabel(p)}</span></a>${one ? `<button type="button" class="btn nojs-hide" data-one="${v.i}" aria-label="Add to cart: ${esc(p.t)}">Add to cart</button>` : `<a class="btn b3" href="${purl(p)}" aria-label="Choose version: ${esc(p.t)}">Choose version</a>`}</li>`;
}).join('')}</ul><span class="vh" role="status" data-sm></span></section>`;
