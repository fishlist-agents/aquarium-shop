import { CATS, P, SITE, catBy, subBy, count, subs, esc, purl } from '../lib.js';
import { page, crumbs, crumbLd } from '../layout.js';
import { listing, parse, isFiltered, qs } from '../listing.js';
import { sizeForm } from './size.js';
import TEXT from '../content/categories.js';
export function category(h, sp) {
  const s = subBy.get(h), c = s ? s.cat : catBy.get(h); if (!c) return null;
  const base = P.filter((p) => s ? p.u === h : p.c === h); if (!base.length) return null;
  const f = parse(sp), path = `/collections/${h}`, t = s ? s.t : c.t, L = listing({ base, f, path });
  if (f.page > L.pages) return null;
  const pg = L.pg > 1 && !isFiltered(f) ? L.pg : 0, cr = s ? [[c.t, `/collections/${c.h}`], [t]] : [[t]];
  const canon = path + (pg ? `?page=${pg}` : '');
  const sub = c.subs.length ? `<div class="w"><nav class="sub" aria-label="${esc(c.t)}"><a href="/collections/${c.h}"${s ? '' : ' aria-current="page"'}>View all</a>${subs(c).map(([x, n]) => `<a href="/collections/${x}"${x === h ? ' aria-current="page"' : ''}>${esc(n)}</a>`).join('')}</nav></div>` : '';
  const T = TEXT[h];
  return page({
    title: `${t} in Singapore${pg ? `, page ${pg}` : ''} | ${SITE.name}`, desc: (pg ? `Page ${pg}. ` : '') + T.m, path, canon, noindex: isFiltered(f), at: h, cat: c.h, cls: 'lh',
    ld: [crumbLd(cr, path), { '@type': 'CollectionPage', name: t, url: SITE.origin + canon, description: T.m, mainEntity: { '@type': 'ItemList', numberOfItems: L.total, itemListElement: L.show.map((x, i) => ({ '@type': 'ListItem', position: (L.pg - 1) * 24 + i + 1, url: SITE.origin + purl(x.p) })) } }],
    body: `${crumbs(cr)}<div class="w"><h1>${esc(t)}</h1><p style="margin-top:8px;max-width:760px">${T.i}</p>${h === 'live-plants' || c.h === 'filters-media' && !s || c.h === 'lighting' && !s ? `<a class="lk" href="/guides/${{ 'live-plants': 'first-aquarium-for-a-flat', 'filters-media': 'filter-size-by-tank-volume', lighting: 'choosing-an-aquarium-light' }[c.h]}">${{ 'live-plants': 'Guide: first planted aquarium for a flat', 'filters-media': 'Guide: which filter size for your tank', lighting: 'Guide: how to choose a light' }[c.h]}</a>` : ''}${c.h === 'aquariums-sets' && h !== 'breeding-isolation-boxes' ? sizeForm(f) : ''}</div>${sub}${L.html}`,
  });
}
