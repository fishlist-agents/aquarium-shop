// Main categories and subcategories. Subcategory tests run in order; the first match wins.
const has = (p, ...t) => t.some((x) => p.tags.has('col-' + x));
const ti = (p, re) => re.test(p.title);
export const CATS = [
  { h: 'aquariums-sets', t: 'Aquariums and sets', s: 'Aquariums', subs: [
    ['tanks-with-cabinet', 'Tanks with cabinet', (p) => p.tank?.type?.includes('Tank + cabinet') || p.tank?.type?.includes('Tank + stand') || (has(p, 'aquarium-combination', 'juwel-aquarium') && !ti(p, /tank only/i))],
    ['terrariums-paludariums', 'Terrariums and paludariums', (p) => p.tank?.type?.includes('Terrarium & paludarium') || has(p, 'paludarium') || ti(p, /terrar|palud/i)],
    ['breeding-isolation-boxes', 'Breeding and isolation boxes', (p) => p.tank?.type?.includes('Breeding box') || ti(p, /breeding|isolation/i)],
    ['betta-tanks-bowls', 'Betta tanks and bowls', (p) => p.tank?.type?.includes('Betta tank & bowl') || ti(p, /betta|bowl/i)],
    ['all-in-one-tanks', 'All-in-one tanks', (p) => p.tank?.type?.some?.((x) => /All-in-one|Starter kit/.test(x)) || ti(p, /set\b|kit\b|biorb|all.in.one|with (built|light|filter)/i)],
    ['glass-tanks', 'Glass tanks', () => true]] },
  { h: 'cabinets-stands', t: 'Cabinets and stands', s: 'Cabinets', subs: [] },
  { h: 'filters-media', t: 'Filters and media', s: 'Filters', subs: [
    ['filter-media', 'Filter media', (p) => p.type === 'Filter Media' || has(p, 'aquarium-supplies-filter-media') || ti(p, /filter foam|carbon|bio ?media|cotton|bacteria (ring|house)/i)],
    ['spare-parts-accessories', 'Spare parts and accessories', (p) => has(p, 'filter-spare-parts', 'filter-accessories') && !ti(p, /surface skimmer \(/i) || p.type === 'Filter Accessories' || ti(p, /inlet sponge|filtergrid|eggcrate/i) || ti(p, /spare|replacement|media bag|sock|guard/i)],
    ['hang-on-filters', 'Hang-on filters', (p) => has(p, 'hang-on-filter') || ti(p, /hang.?on/i)],
    ['canister-filters', 'Canister filters', (p) => has(p, 'external-canister-filter') || ti(p, /canister|external filter/i)],
    ['uv-clarifiers', 'UV clarifiers', (p) => has(p, 'uv-filter') || ti(p, /\bUV/)],
    ['internal-sponge-filters', 'Internal and sponge filters', (p) => has(p, 'internal-filter') || ti(p, /internal|sponge|corner|low level/i)],
    ['other-filters', 'Overhead and other filters', () => true]] },
  { h: 'lighting', t: 'Lighting', s: 'Lights', subs: [
    ['brackets-shades', 'Brackets and shades', (p) => ti(p, /bracket|shade|hanging bar|hang bar|suction cap|smart plug|extension|hydrobar|frost stand/i) && !ti(p, /led lamp/i)],
    ['submersible-lights', 'Submersible and tube lights', (p) => (has(p, 'submersible-lamp') && !ti(p, /Z400/)) || ti(p, /submersible|T5 LED|novolux/i)],
    ['t5-lights', 'T5 fixtures', (p) => has(p, 't5ho-lamp') || ti(p, /T5HO/i)],
    ['marine-lights', 'Marine lights', (p) => ti(p, /marine|reef|seawater|\bSEA\b|sky ?blue/i)],
    ['clip-on-nano-lights', 'Clip-on and nano lights', (p) => ti(p, /clip|nano|mini|spotlight|desk lamp|wabi|mag-max|small/i)],
    ['led-lights', 'LED lights', () => true]] },
  { h: 'live-plants', t: 'Live plants', s: 'Live plants', subs: [
    ['mosses', 'Mosses', (p) => p.plant?.place.includes('Moss') || ti(p, /moss|fissiden|riccia/i)],
    ['epiphytes', 'Epiphytes', (p) => p.plant?.place.includes('Epiphyte') || ti(p, /anubias|bucephalandra|java fern|microsor|bolbitis/i)],
    ['floating-plants', 'Floating plants', (p) => p.plant?.place.includes('Floating')],
    ['foreground-carpet-plants', 'Foreground and carpet', (p) => p.plant?.place.includes('Foreground')],
    ['midground-plants', 'Midground', (p) => p.plant?.place.includes('Midground')],
    ['background-plants', 'Background', (p) => p.plant?.place.includes('Background')],
    ['other-plants', 'Other plants', () => true]] },
  { h: 'substrate', t: 'Substrate', s: 'Substrate', subs: [
    ['planted-soil', 'Planted soil', (p) => ti(p, /soil/i)],
    ['root-additives', 'Root and base additives', (p) => has(p, 'plant-root-additive', 'plant-base-fertilizing-system') || ti(p, /fertil|power sand|base/i)],
    ['sand-gravel', 'Sand and gravel', () => true]] },
  { h: 'decoration', t: 'Decoration', s: 'Decoration', subs: [
    ['driftwood-rock', 'Driftwood and rock', (p) => has(p, 'driftwood', 'rock-stone') || ti(p, /driftwood|dragon stone|seiryu|lava|\bwood\b/i)],
    ['aquascaping-tools', 'Aquascaping tools', (p) => has(p, 'aquascaping-tools') || ti(p, /scissor|tweezer|glue|tool/i)],
    ['artificial-plants', 'Artificial plants', (p) => has(p, 'artificial-plants-1', 'biorb-plants') || ti(p, /artificial|plastic plant|plant/i)],
    ['ornaments', 'Ornaments and backgrounds', () => true]] },
  { h: 'co2-systems', t: 'CO2 systems', s: 'CO2', subs: [] },
  { h: 'pumps-air', t: 'Pumps and air', s: 'Pumps', subs: [
    ['wavemakers', 'Wavemakers', (p) => has(p, 'wave-maker') || ti(p, /wave ?maker|gyre|crossflow/i)],
    ['air-stones-accessories', 'Air stones and accessories', (p) => has(p, 'air-stone-diffuser', 'air-accessories', 'air-pump-spares') || ti(p, /air stone|bubble|diffuser|airline|air tube/i)],
    ['air-pumps', 'Air pumps', (p) => has(p, 'air-pump') || p.type === 'Air Equipment' || ti(p, /air pump/i)],
    ['pump-spare-parts', 'Pump spare parts', (p) => has(p, 'water-pump-spare-parts') || ti(p, /spare|impeller|parts/i)],
    ['water-pumps', 'Water pumps', () => true]] },
  { h: 'heating-cooling', t: 'Heating and cooling', s: 'Heating, cooling', subs: [
    ['heaters', 'Heaters', (p) => ti(p, /heat|protemp/i)],
    ['chillers', 'Chillers', (p) => ti(p, /chiller/i)],
    ['fans-thermometers', 'Fans and thermometers', () => true]] },
  { h: 'water-care', t: 'Water care', s: 'Water care', subs: [
    ['plant-fertilisers', 'Plant fertilisers', (p) => has(p, 'plant-fertilizer') || ti(p, /fertili|ferrotabs|ferropol/i)],
    ['test-kits', 'Test kits and meters', (p) => has(p, 'water-testing') || ti(p, /test|\bpen\b|refractometer|calibration/i)],
    ['shrimp-minerals', 'Shrimp minerals', (p) => ti(p, /saltyshrimp|shrimp|madfu|GH/) && !ti(p, /planaria/i)],
    ['algae-snail-control', 'Algae and snail control', (p) => has(p, 'aquarium-supplies-algae-control', 'snail-planaria-removal') || ti(p, /algae|algol|snail|planaria/i)],
    ['medication', 'Medication', (p) => has(p, 'medication') || ti(p, /cure|medic|treat|white spot|parasite|fung/i)],
    ['conditioners-bacteria', 'Conditioners and bacteria', () => true]] },
  { h: 'fish-food', t: 'Fish food', s: 'Fish food', subs: [
    ['shrimp-snail-food', 'Shrimp and snail food', (p) => (has(p, 'shrimp-food', 'shrimp-products') || ti(p, /shrimp (food|dinner|baby|lollies|treat)|shrimpfit|snail|glasgarten|shrimp/i)) && !ti(p, /brine|BBS|arowana|bassleer/i)],
    ['turtle-food', 'Turtle and reptile food', (p) => ti(p, /turtle|tortoise|reptile|mealworm|superworm/i)],
    ['pond-goldfish-food', 'Koi and goldfish food', (p) => has(p, 'goldfish-food', 'koi-food') || ti(p, /koi|goldfish|pond/i)],
    ['frozen-dried-food', 'Freeze-dried, frozen and brine shrimp', (p) => ti(p, /dried|frozen|bloodworm|tubifex|brine|BBS/i)],
    ['marine-food', 'Marine and coral food', (p) => has(p, 'marine-fish-food', 'marine-coral-food-supplement', 'marine-fish-coral-food') || ti(p, /marine|coral/i)],
    ['feeders', 'Feeders', (p) => p.type === 'Feed Accessories' || ti(p, /feeder$|feeding (ring|tube)|automatic/i)],
    ['tropical-fish-food', 'Tropical fish food', () => true]] },
  { h: 'marine', t: 'Marine', s: 'Marine', subs: [
    ['marine-salt', 'Marine salt', (p) => has(p, 'marine-salt') || ti(p, /reef salt|sea salt|hybrid pro/i)],
    ['marine-equipment', 'Reactors, rock and equipment', (p) => has(p, 'marine-equipment-accessories') || ti(p, /skimmer|reactor|rock|glue|frag|scrubber|jump|reef x/i)],
    ['marine-coral-food', 'Coral food', (p) => has(p, 'marine-fish-coral-food', 'marine-coral-food-supplement')],
    ['marine-supplements', 'Supplements and additives', () => true]] },
  { h: 'accessories', t: 'Maintenance and accessories', s: 'Maintenance', subs: [
    ['cleaning', 'Cleaning', (p) => has(p, 'cleaning-equipment') || ti(p, /clean|scraper|siphon|brush|water changer/i)],
    ['hoses-connectors', 'Hoses and connectors', (p) => has(p, 'hosing-connector', 'filter-accessories', 'filter-spare-parts') || ti(p, /hose|pipe|inlet|outflow|connector|clips/i)],
    ['nets-breeding', 'Nets and breeding', (p) => has(p, 'aquarium-net', 'breeding-equipment') || ti(p, /net\b|breeding|hatchery|isolation|handling cup/i)],
    ['electrical', 'Timers and sockets', (p) => has(p, 'electrical-appliances') || ti(p, /socket|timer/i)],
    ['other-accessories', 'Other accessories', () => true]] },
];
export function classify(p) {
  const T = p.type;
  const m = (h) => h;
  if (p.plant) return m('live-plants');
  if (/mastertank/i.test(p.title)) return 'aquariums-sets';
  if (/caddy cabinet/i.test(p.title)) return 'cabinets-stands';
  if (/polycarbonate jump|reef x \(/i.test(p.title)) return 'marine';
  if (/waterfall decoration/i.test(p.title)) return 'decoration';
  if (/cyanoacrylate/i.test(p.title)) return 'decoration';
  if (/air scrubber/i.test(p.title)) return 'marine';
  if (/hang on filter/i.test(p.title)) return 'filters-media';
  if (/heater|chiller|cooling fan|protemp|thermometer/i.test(p.title) && !/filter/i.test(p.title)) return 'heating-cooling';
  if (/test kit|testpro|test strip|ICP|\btest\b|refractometer|\bpen\b|ph buffer|calibration/i.test(p.title) || has(p, 'water-testing') && !/ lab\b/i.test(p.title)) return 'water-care';
  if (/ lab\b/i.test(p.title) && /aquaforest/i.test(p.title)) return 'marine';
  if (/tweezer|scissor/i.test(p.title)) return 'decoration';
  if (/co2/i.test(p.title) && !/plant light|direct test/i.test(p.title)) return 'co2-systems';
  if (/vitachem|pellets/i.test(p.title)) return 'fish-food';
  if (/^(Fish Food|Feed Accessories)$/.test(T)) return 'fish-food';
  if (/Substrate/.test(T)) return 'substrate';
  if (/Decor|Background/.test(T)) return 'decoration';
  if (/Lighting/.test(T)) return 'lighting';
  if (/eggcrate|carbon wool|filtration mat|magic cube|pneumatic sponge|shrimp (filter )?guard|bio sponge|sponge set/i.test(p.title)) return 'filters-media';
  if (/^(Filter|Aquarium Filter)|^filter$/i.test(T)) return 'filters-media';
  if (/Water Pump|Air Equipment/.test(T) || /eccoflow|eden aquarium pump|cp air pump|bubble bar/i.test(p.title)) return 'pumps-air';
  if (/^Cabinet/.test(T)) return 'cabinets-stands';
  if (T === 'Marine' || /plug rocks|lubricant|air scrubber/i.test(p.title)) return 'marine';
  if (/^(Additives|Aquarium Water|Aquarium solutions|Turtle Product)/.test(T)) return 'water-care';
  if (/^(Biorb|Aquariums|Tank &|Aquarium Set|Other Tank|High Clarity|Normal Glass|Paludarium|Starter Kit)/i.test(T) || p.tank?.type?.length) return 'aquariums-sets';
  if (T === '') {
    if (/sand|pebbles/i.test(p.title)) return 'substrate';
    if (/coral|plate/i.test(p.title) && /biorb/i.test(p.title)) return 'decoration';
    if (/air pump/i.test(p.title)) return 'pumps-air';
    if (/filter|carbon/i.test(p.title)) return 'filters-media';
    if (/food|worm|novodragon|pronovo|propond|bassleer|tartafood|agivert|feed|treats|tabs?\b|oyster/i.test(p.title)) return 'fish-food';
    if (/tank/i.test(p.title)) return 'aquariums-sets';
    if (/hose|scraper|proclean/i.test(p.title)) return 'accessories';
    return 'water-care';
  }
  return 'accessories';
}
export const subOf = (cat, p) => { for (const [h, , f] of cat.subs) if (f(p)) return h; return null; };
