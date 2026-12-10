// Bouwt de kaart- en regiodata uit Natural Earth (publiek domein, 1:10 miljoen).
// Gebruik: node scripts/build-map.mjs <map met Natural Earth .geojson-bestanden>
// Benodigd: ne_10m_admin_0_countries, ne_10m_admin_1_states_provinces, ne_10m_lakes,
// ne_10m_populated_places, ne_10m_roads, ne_10m_railroads.
// Bron: https://github.com/nvkelso/natural-earth-vector (geojson/).
//
// Uitvoer:
// - src/data/map/europe.json   landen, regio's, grenzen en meren als SVG-paden
// - src/data/map/infra.json    wegen en spoorlijnen (wordt later geladen)
// - src/data/europe/regions.json  regio's per land met gewichten voor bevolking en bbp
// - src/data/europe/cities.json   grote steden per speelbaar land (behalve Nederland)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { geoArea, geoAzimuthalEqualArea, geoBounds, geoCentroid, geoContains, geoPath } from 'd3-geo';
import { merge, mesh } from 'topojson-client';
import { topology } from 'topojson-server';
import { GROUP_BY_REGION, HEIGHT, NL_PROVINCES, PLAYABLE, ROTATE, VIEW, WIDTH, skipUnit, slug } from './map-config.mjs';
import { linesToPath } from './map-lines.mjs';

const dir = process.argv[2];
if (!dir) throw new Error('Geef de map met Natural Earth-bestanden op.');
const read = (name) => JSON.parse(readFileSync(join(dir, `${name}.geojson`), 'utf8'));
const round1 = (x) => Math.round(x * 10) / 10;

function intersectsView(f) {
  const [[w, s], [e, n]] = geoBounds(f);
  if (w > e) return n > VIEW.south; // over de datumgrens (Rusland)
  return e > VIEW.west - 10 && w < VIEW.east + 10 && n > VIEW.south - 5 && s < VIEW.north + 5;
}

// Projectie: Lambert azimutaal, gecentreerd op Europa (zoals EU-kaarten).
const edge = [];
for (let i = 0; i <= 20; i++) {
  const lon = VIEW.west + ((VIEW.east - VIEW.west) * i) / 20;
  const lat = VIEW.south + ((VIEW.north - VIEW.south) * i) / 20;
  edge.push([lon, VIEW.south], [lon, VIEW.north], [VIEW.west, lat], [VIEW.east, lat]);
}
const projection = geoAzimuthalEqualArea()
  .rotate(ROTATE)
  .fitSize([WIDTH, HEIGHT], { type: 'MultiPoint', coordinates: edge })
  .clipExtent([
    [-50, -50],
    [WIDTH + 50, HEIGHT + 50],
  ]);
// Geen vereenvoudiging: alles houdt het detail van de 1:10 miljoen-kaart.
const path = geoPath(projection).digits(1);
const finePath = geoPath(projection).digits(2);

// ---- Landen ---------------------------------------------------------------
const countries = read('ne_10m_admin_0_countries').features.filter(intersectsView);
const land = countries
  .filter((f) => !PLAYABLE.includes(f.properties.ADM0_A3))
  .map((f) => ({ id: f.properties.ADM0_A3, name: f.properties.NAME_NL || f.properties.NAME, d: path(f) ?? '' }))
  .filter((c) => c.d);
const countryTopo = topology({ c: { type: 'FeatureCollection', features: countries } });
const borders = path(mesh(countryTopo, countryTopo.objects.c, (a, b) => a !== b)) ?? '';

// ---- Regio's van speelbare landen --------------------------------------------
const units = read('ne_10m_admin_1_states_provinces').features.filter(
  (f) => PLAYABLE.includes(f.properties.adm0_a3) && !skipUnit(f.properties),
);
function groupKey(p) {
  if (p.adm0_a3 === 'NLD') return `NLD|${NL_PROVINCES[p.iso_3166_2]}`;
  if (GROUP_BY_REGION.has(p.adm0_a3) && p.region) return `${p.adm0_a3}|${p.region}`;
  return `${p.adm0_a3}|${p.adm1_code}`;
}
units.forEach((f) => (f.properties.group = groupKey(f.properties)));
const unitTopo = topology({ u: { type: 'FeatureCollection', features: units } });
const geoms = unitTopo.objects.u.geometries;

const groups = new Map();
geoms.forEach((g, i) => {
  const p = units[i].properties;
  if (!groups.has(p.group)) groups.set(p.group, { units: [], props: [] });
  groups.get(p.group).units.push(g);
  groups.get(p.group).props.push(p);
});

const usedIds = new Set();
const regions = [];
for (const [key, { units: gs, props }] of groups) {
  const country = props[0].adm0_a3;
  const grouped = gs.length > 1 || (GROUP_BY_REGION.has(country) && props[0].region);
  const name =
    country === 'NLD'
      ? props[0].name
      : grouped
        ? props[0].region
        : props[0].name_nl || props[0].name;
  let id = country === 'NLD' ? key.split('|')[1] : `${country.toLowerCase()}-${slug(name)}`;
  while (usedIds.has(id)) id += '-2';
  usedIds.add(id);
  const feature = { type: 'Feature', properties: {}, geometry: merge(unitTopo, gs) };
  regions.push({ id, country, name, feature });
}
// ---- Steden: gewichten voor regio's, en de grote steden zelf ----------------------
const places = read('ne_10m_populated_places').features.map((f) => f.properties);
for (const r of regions) {
  r.bounds = geoBounds(r.feature);
  r.area = geoArea(r.feature);
  r.cityPop = 0;
}
function regionOf(country, lon, lat) {
  const candidates = regions.filter((r) => r.country === country);
  const inside = candidates.find((r) => {
    const [[w, s], [e, n]] = r.bounds;
    return lon >= w - 0.1 && lon <= e + 0.1 && lat >= s - 0.1 && lat <= n + 0.1 && geoContains(r.feature, [lon, lat]);
  });
  if (inside) return inside;
  // Kustplaatsen vallen soms net buiten de lijn: neem de dichtstbijzijnde regio.
  let best = null;
  let bestD = Infinity;
  for (const r of candidates) {
    const [cx, cy] = geoCentroid(r.feature);
    const d = (cx - lon) ** 2 + (cy - lat) ** 2;
    if (d < bestD) [best, bestD] = [r, d];
  }
  return best;
}
const playablePlaces = places.filter((p) => PLAYABLE.includes(p.ADM0_A3));
for (const p of playablePlaces) {
  p.region = regionOf(p.ADM0_A3, p.LONGITUDE, p.LATITUDE);
  if (p.region) p.region.cityPop += p.POP_MAX;
}

const regionData = regions.map((r) => {
  const same = regions.filter((x) => x.country === r.country);
  const cityShare = r.cityPop / Math.max(1, same.reduce((s, x) => s + x.cityPop, 0));
  const areaShare = r.area / same.reduce((s, x) => s + x.area, 0);
  return {
    id: r.id,
    country: r.country,
    name: r.name,
    // Schatting: 65% van de bevolking woont naar rato van de steden, 35% naar oppervlakte.
    popWeight: Math.round((0.65 * cityShare + 0.35 * areaShare) * 1e5) / 1e5,
    // Steden zijn productiever: 80% naar steden, 20% naar oppervlakte.
    gdpWeight: Math.round((0.8 * cityShare + 0.2 * areaShare) * 1e5) / 1e5,
  };
});

const cities = [];
for (const country of PLAYABLE.filter((c) => c !== 'NLD')) {
  const list = playablePlaces
    .filter((p) => p.ADM0_A3 === country && p.region)
    .sort((a, b) => b.POP_MAX - a.POP_MAX);
  const chosen = list.filter((p, i) => i < 2 || p.ADM0CAP === 1 || p.POP_MAX >= 100_000).slice(0, 15);
  for (const p of chosen) {
    cities.push({
      country,
      region: p.region.id,
      name: p.NAME_NL || p.NAME,
      lon: Math.round(p.LONGITUDE * 1000) / 1000,
      lat: Math.round(p.LATITUDE * 1000) / 1000,
      population: Math.round(p.POP_MAX / 1000) * 1000,
      capital: p.ADM0CAP === 1,
    });
  }
}
// Alleen een naam op de kaart: grote steden in niet-speelbare landen.
const labels = places
  .filter((p) => !PLAYABLE.includes(p.ADM0_A3) && p.SCALERANK <= 3)
  .map((p) => ({ name: p.NAME_NL || p.NAME, xy: projection([p.LONGITUDE, p.LATITUDE]) }))
  .filter(({ xy }) => xy && xy[0] > 0 && xy[0] < WIDTH && xy[1] > 0 && xy[1] < HEIGHT)
  .map(({ name, xy }) => ({ name, x: round1(xy[0]), y: round1(xy[1]) }));

// ---- Wegen en spoor ------------------------------------------------------------
const inView = ([lon, lat]) => lon > VIEW.west - 5 && lon < VIEW.east + 5 && lat > VIEW.south - 3 && lat < VIEW.north + 3;
function lines(features, keep) {
  const out = [];
  for (const f of features) {
    if (!f.geometry || !keep(f.properties)) continue;
    const ls = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const l of ls) if (l.some(inView)) out.push(l);
  }
  return out;
}
const roadFeatures = read('ne_10m_roads').features;
const railFeatures = read('ne_10m_railroads').features;
const infra = {
  motorways: linesToPath(lines(roadFeatures, (p) => p.type === 'Major Highway'), projection),
  roads: linesToPath(
    lines(roadFeatures, (p) => p.type === 'Secondary Highway' || (p.type === 'Road' && p.scalerank <= 7)),
    projection,
  ),
  rail: linesToPath(lines(railFeatures, (p) => p.category === 1 || p.scalerank <= 7), projection),
};

// ---- Wegschrijven --------------------------------------------------------------
const map = {
  width: WIDTH,
  height: HEIGHT,
  projection: { rotate: ROTATE, scale: projection.scale(), translate: projection.translate() },
  land,
  regions: regions.map((r) => {
    const [cx, cy] = projection(geoCentroid(r.feature));
    const d = (r.country === 'NLD' ? finePath : path)(r.feature) ?? '';
    return { id: r.id, country: r.country, d, cx: round1(cx), cy: round1(cy) };
  }),
  borders,
  lakes: read('ne_10m_lakes')
    .features.filter((f) => intersectsView(f) && (f.properties.scalerank ?? 9) <= 6)
    .map((f) => path(f) ?? '')
    .filter((d) => d),
  labels,
};

mkdirSync('src/data/europe', { recursive: true });
const write = (file, data) => {
  writeFileSync(file, JSON.stringify(data));
  console.log(`${file}: ${Math.round(JSON.stringify(data).length / 1024)} kB`);
};
write('src/data/map/europe.json', map);
write('src/data/map/infra.json', infra);
write('src/data/europe/regions.json', regionData);
write('src/data/europe/cities.json', cities);
console.log(`${land.length} andere landen, ${regions.length} regio's, ${cities.length} steden`);
