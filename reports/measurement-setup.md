# Measurement across aquariumshop.sg and fishlist.com.sg

None of this is set up yet. AquariumShop.sg has no measurement code so far; purchases are measured only on Fishlist.

## What the site already does
- Adds `utm_source=aquariumshop&utm_medium=referral&utm_campaign=preview` to the checkout link (change the campaign name before launch).
- Passes on the `gclid`, `gbraid`, `wbraid` and `fbclid` the customer arrived with.

## GA4
1. Use the same data stream on AquariumShop.sg as on Fishlist. Fishlist's code shows `G-DZYVDRXBS5`; confirm that it is the right one.
2. Admin → Data streams → Configure tag settings → Configure your domains: add `aquariumshop.sg` and `fishlist.com.sg`.
3. In the same place, add `aquariumshop.sg` and `fishlist.com.sg` to the list of unwanted referrals, so that a visit keeps its original source.
4. The checkout button navigates by script, not by a normal link. The `_gl` parameter is therefore not added automatically and must be added when the tag is installed.
5. **Conflict that needs a decision:** `utm_source=aquariumshop` overwrites the original source (Google Ads, for example) with aquariumshop in GA4. While measurement is separate, the UTM helps. Once a shared stream with `_gl` is running, I recommend removing the UTM from the link.
6. Add the events `view_item`, `add_to_cart` and `begin_checkout`. Keep `purchase` on Fishlist only, otherwise a purchase is counted twice.

## Google Ads
1. The tag `AW-16922420445` is visible on Fishlist. If ads are to lead to AquariumShop.sg, it must be on both domains.
2. Turn on the conversion linker on both domains and add both to the tag's domain settings.
3. Keep one primary purchase conversion. Do not use both the GA4 import and the direct tag as primary.
4. Auto-tagging must be on.

## Consent
Before installing tags, decide how to handle visitor consent and describe the measurement in the privacy policy.

## Test before running ads
1. Open `https://aquariumshop.sg/?gclid=test123`, add an item to the cart and go to checkout.
2. Check that the Fishlist address contains `gclid` and `_gl`; do not submit the order.
3. In GA4 DebugView, check that this is one visit, not two.
4. With the client's approval, place one real order and check that it is counted once.

## Google Shopping
Google lists a checkout on a different domain as an error: https://support.google.com/merchants/answer/14994242.
Before running Shopping ads, I suggest a small test: 5–10 ordinary products in a separate data source, then wait for the review result. If they are not approved, the options are to send the ads straight to Fishlist or to have a checkout on the shop's own domain.
