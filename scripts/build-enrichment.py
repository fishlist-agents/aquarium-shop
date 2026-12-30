"""Builds data/enrichment.json from saved read-only Shopify Admin exports.
Usage: python3 -I scripts/build-enrichment.py export1.json export2.json ...
Export query: products(status:active, not live-stock) { handle, custom.tank_*, custom.placement,
custom.care_level metafields, variants { legacyResourceId barcodes } }. Never writes to Shopify."""
import json, re, sys
def ean(s):
    s = (s or '').strip()
    if not re.fullmatch(r'\d{8}|\d{12,14}', s) or len(set(s)) == 1: return None
    d = [int(c) for c in s]; t = sum(x * (3 if i % 2 == 0 else 1) for i, x in enumerate(reversed(d[:-1])))
    return s if (10 - t % 10) % 10 == d[-1] else None
out, gtin, seen = {}, {}, {}
for f in sys.argv[1:]:
    P = json.load(open(f))['data']['products']
    if P['pageInfo']['hasNextPage']: print('note: more pages after', f, file=sys.stderr)
    for n in P['nodes']:
        r = {k: (json.loads(n[a]['value']) if n[a]['value'].startswith('[') else n[a]['value']) for k, a in dict(length='l', volume='v', type='t', includes='i', sizes='s', placement='pl', care='cl').items() if n.get(a)}
        if r: out[n['handle']] = r
        for v in n['variants']['nodes']:
            for b in v['barcodes']['nodes']:
                g = ean(b['value'])
                if g: gtin[v['legacyResourceId']] = g; seen.setdefault(g, []).append(v['legacyResourceId'])
dup = {g for g, v in seen.items() if len(v) > 1}
gtin = {k: g for k, g in gtin.items() if g not in dup}
json.dump({'products': dict(sorted(out.items())), 'gtin': dict(sorted(gtin.items()))}, open('data/enrichment.json', 'w'), ensure_ascii=False, indent=0)
print(len(out), 'products with attributes,', len(gtin), 'valid GTINs,', len(dup), 'duplicate GTINs dropped')
