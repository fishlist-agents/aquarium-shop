import { fish } from '../fish.js';
import { SITE, P, esc, br, money, count, inStock } from '../lib.js';
import { page, crumbs, crumbLd, org } from '../layout.js';
import POL from '../data/policies.js';
import { GUIDES } from '../content/guides.js';
const wrap = (path, t, d, body, { at = '', cr = [[t]], h1 = t, ld = [], title } = {}) => page({ title: `${title || t} | ${SITE.name}`, desc: d, path, at, ld: [crumbLd(cr, path), ...ld], cls: 'lh', body: `${crumbs(cr)}<article class="w"><div class="tx"><h1>${esc(h1)}</h1>${body}</div></article>` });
export const returnsHtml = () => `<h2>Equipment and dry goods</h2>
<p>Please check your order when it arrives. If something is damaged, missing or not what you ordered, email <a href="mailto:${SITE.email}">${SITE.email}</a> within ${br('report')} days with your order number and photos. We will replace the item or refund it, and we cover the return delivery.</p>
<p>If a product turns out to be faulty later, contact us. We will repair or replace it, or refund you where that is not possible. Manufacturer warranties apply in addition.</p>
<p>Changed your mind? You can return unused items in their original packaging within ${br('changeMind')} days of delivery. Return delivery is paid by ${br('paidBy')}. Opened fish food, water treatments and medication, and tanks that have held water, cannot be returned unless they are faulty.</p>
<h2>Live plants</h2>
<p>Plants are perishable. If they arrive damaged or in poor condition, send us photos within ${br('plants')} of delivery and we will replace or refund them. We cannot accept change-of-mind returns on plants.</p>
<h2>Refunds</h2>
<p>Approved refunds go back to your original payment method within ${br('refund')} working days.</p>
<p>Nothing in this policy limits your rights under Singapore’s Consumer Protection (Fair Trading) Act.</p>`;
const FAQ = [
  ['How much is delivery?', 'S$10 in Singapore, or free when your order reaches S$100.'],
  ['How fast is delivery?', 'We deliver equipment within 48 hours with our own transport. Most live plants take 5 to 7 days; the product page shows the time for each plant.'],
  ['Why do I pay on fishlist.com.sg?', 'Fishlist is our sister store. Both are run by the same company, with the same prices, stock and delivery. Your cart moves to the Fishlist checkout with the products you chose.'],
  ['Do you sell live plants?', () => `Yes. We list ${count('live-plants')} <a href="/collections/live-plants">live plants</a>, and you can filter them by placement, difficulty, light and CO2.`],
  ['Do you sell fish or shrimp?', () => `Fish and shrimp are sold at <a href="${SITE.fishlist}">fishlist.com.sg</a>.`],
  ['How do I find a filter for my tank?', () => 'Enter your tank volume in the <a href="/find">tank finder</a>, or read <a href="/guides/filter-size-by-tank-volume">which filter size your tank needs</a>.'],
  ['Can I return a product?', () => 'Yes, under the conditions in our <a href="/policies/refund-policy">returns policy</a>. Equipment and live plants have different rules.'],
  ['Do you set up the tank for me?', 'No. We deliver the products; setup is not part of the order.'],
];
const PAGES = {
  about: () => wrap('/pages/about', 'About us', 'AquariumShop.sg is the equipment and plant store of the Fishlist family, run by Yong Aquarium Trading in Singapore.', `<p class="lead">AquariumShop.sg sells aquariums, equipment and live plants in Singapore. It is the sister store of Fishlist, where you can buy fish and shrimp.</p><p>Both stores are run by ${SITE.company}. Prices, stock and delivery are the same, and you pay on fishlist.com.sg.</p><h2>What you find here</h2><ul><li>${count('aquariums-sets')} aquariums and sets, with volume and size listed</li><li>${count('filters-media')} filters and filter media</li><li>${count('live-plants')} live plants</li><li><a href="/collections">All categories</a></li></ul><h2>How we list products</h2><p>Suitable tank volume, flow and size come from the maker. Where the maker does not state a figure, we say so.</p><h2>Contact</h2><p>${SITE.company}<br>${SITE.address}<br><a href="mailto:${SITE.email}">${SITE.email}</a></p>`, { ld: [org()] }),
  contact: () => wrap('/pages/contact', 'Contact', 'Contact AquariumShop.sg by email about products, orders and delivery in Singapore.', `<div class="fz"><div><p class="lead">Email us at <a href="mailto:${SITE.email}">${SITE.email}</a>.</p><p style="margin-top:14px">For a question about an order, add your order number. For advice on equipment, tell us your tank’s volume and length.</p></div>${fish('help', { w: 176, eager: true })}</div><h2>Company</h2><p>${SITE.company}<br>${SITE.address}</p>`, { ld: [org()] }),
  delivery: () => wrap('/pages/delivery', 'Delivery', 'Delivery in Singapore costs S$10 and is free from S$100. Equipment arrives within 48 hours, most live plants in 5–7 days.', `<div class="fz"><div><p class="lead">Delivery in Singapore costs S$10. It is free when your order reaches S$100.</p></div>${fish('box', { w: 160, eager: true })}</div><div class="tw"><table><thead><tr><th>What you order</th><th>Delivery time</th></tr></thead><tbody><tr><th>Equipment, food and water care</th><td>Within 48 hours</td></tr><tr><th>Live plants</th><td>Most in 5–7 days. The product page shows the time for each plant.</td></tr></tbody></table></div><p>We deliver with our own transport and send you information about the delivery.</p><h2>What is included</h2><p>We bring the products to your address. Setting up the tank, connecting equipment and filling it with water are not part of the delivery.</p><h2>When your order arrives</h2><p>Check it straight away. If something is damaged or missing, see the <a href="/policies/refund-policy">returns policy</a>.</p>`),
  faq: () => wrap('/pages/faq', 'Questions and answers', 'Answers about delivery, payment on Fishlist, live plants and returns at AquariumShop.sg.', FAQ.map(([q, a]) => `<h2>${q}</h2><p>${typeof a === 'function' ? a() : a}</p>`).join('')),
};
export const info = (h) => PAGES[h]?.();
export function policy(h) {
  const path = `/policies/${h}`;
  if (h === 'refund-policy') return wrap(path, 'Returns policy', 'How to return equipment and report damaged live plants at AquariumShop.sg.', returnsHtml());
  const t = { 'terms-of-service': ['Terms of service', 'Terms of service for AquariumShop.sg and the Fishlist checkout.'], 'shipping-policy': ['Shipping policy', 'Shipping policy for orders from AquariumShop.sg in Singapore.'], 'privacy-policy': ['Privacy policy', 'How your personal data is handled when you use AquariumShop.sg and the Fishlist checkout.'] }[h];
  return t && wrap(path, t[0], t[1], POL[h]);
}
export function guides() {
  return page({ title: `Aquarium buying guides | ${SITE.name}`, desc: 'Four aquarium buying guides for Singapore: filter size, lighting, a first tank for a flat and water care.', path: '/guides', at: 'guides', cls: 'lh', ld: [crumbLd([['Buying guides']], '/guides')], body: `${crumbs([['Buying guides']])}<div class="w"><h1>Buying guides</h1><div class="gd">${GUIDES.map((g) => `<a href="/guides/${g.s}"><b>${g.t}</b><p>${g.d}</p></a>`).join('')}</div></div>` });
}
export function guide(s) {
  const g = GUIDES.find((x) => x.s === s); if (!g) return null;
  const path = `/guides/${s}`;
  return wrap(path, g.n, g.d, g.body() + `<h2>More guides</h2><ul>${GUIDES.filter((x) => x !== g).map((x) => `<li><a href="/guides/${x.s}">${x.t}</a></li>`).join('')}</ul>`, { at: 'guides', cr: [['Buying guides', '/guides'], [g.n]], h1: g.t, title: g.t, ld: [{ '@type': 'Article', headline: g.t, description: g.d, url: SITE.origin + path, datePublished: '2026-12-30', dateModified: '2026-12-30', author: { '@type': 'Organization', name: SITE.name, url: SITE.origin }, publisher: { '@id': SITE.origin + '/#store', '@type': 'OnlineStore', name: SITE.name } }] });
}
export const notFound = () => page({ title: `Page not found | ${SITE.name}`, desc: 'This page does not exist.', path: '/404', noindex: true, cls: 'lh', body: `<div class="w fz" style="padding-top:32px"><div><h1>We could not find this page</h1><p style="margin:12px 0">The product may have been removed. Search above, or start from a category.</p><a class="btn" href="/collections">View all categories</a></div>${fish('lens', { w: 240, eager: true })}</div>` });
