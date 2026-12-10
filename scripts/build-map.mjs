// Bouwt src/data/map/europe.json uit Natural Earth-data (publiek domein).
// Gebruik: node scripts/build-map.mjs <map met Natural Earth .geojson-bestanden>
// Benodigd: ne_10m_admin_0_countries, ne_10m_admin_1_states_provinces, ne_10m_lakes.
// Bron: https://github.com/nvkelso/natural-earth-vector (geojson/).

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { geoAzimuthalEqualArea, geoBounds, geoCentroid, geoPath } from 'd3-geo';

const dir = process.argv[2];
if (!dir) throw new Error('Geef de map met Natural Earth-bestanden op.');
const read = (name) => JSON.parse(readFileSync(join(dir, `${name}.geojson`), 'utf8'));

const WIDTH = 1600;
const HEIGHT = 1300;
// Zichtbaar gebied in lengte- en breedtegraden.
const VIEW = { west: -25, east: 45, south: 33, north: 71 };

const PROVINCES = {
  'NL-GR': 'groningen',
  'NL-FR': 'fryslan',
  'NL-DR': 'drenthe',
  'NL-OV': 'overijssel',
  'NL-FL': 'flevoland',
  'NL-GE': 'gelderland',
  'NL-UT': 'utrecht',
  'NL-NH': 'noord-holland',
  'NL-ZH': 'zuid-holland',
  'NL-ZE': 'zeeland',
  'NL-NB': 'noord-brabant',
  'NL-LI': 'limburg',
};

function intersectsView(f) {
  const [[w, s], [e, n]] = geoBounds(f);
  // Landen over de datumgrens (Rusland) geven w > e; die laten we altijd toe.
  if (w > e) return n > VIEW.south;
  return e > VIEW.west - 10 && w < VIEW.east + 10 && n > VIEW.south - 5 && s < VIEW.north + 5;
}

const countries = read('ne_10m_admin_0_countries').features.filter(
  (f) => f.properties.ADM0_A3 !== 'NLD' && intersectsView(f),
);
const provinces = read('ne_10m_admin_1_states_provinces').features.filter(
  (f) => PROVINCES[f.properties.iso_3166_2],
);
const lakes = read('ne_10m_lakes').features.filter(
  (f) => intersectsView(f) && (f.properties.scalerank ?? 9) <= 6,
);

// Geen vereenvoudiging: elk land houdt al het detail van de 1:10 miljoen-kaart.

// Projectie: Lambert azimutaal, gecentreerd op Europa (zoals EU-kaarten).
const edge = [];
for (let i = 0; i <= 20; i++) {
  const lon = VIEW.west + ((VIEW.east - VIEW.west) * i) / 20;
  const lat = VIEW.south + ((VIEW.north - VIEW.south) * i) / 20;
  edge.push([lon, VIEW.south], [lon, VIEW.north], [VIEW.west, lat], [VIEW.east, lat]);
}
const projection = geoAzimuthalEqualArea()
  .rotate([-10, -52])
  .fitSize([WIDTH, HEIGHT], { type: 'MultiPoint', coordinates: edge })
  .clipExtent([
    [-50, -50],
    [WIDTH + 50, HEIGHT + 50],
  ]);
const path = geoPath(projection).digits(1);
// Provincies met meer decimalen, omdat je daar het verst op inzoomt.
const finePath = geoPath(projection).digits(2);

const out = {
  width: WIDTH,
  height: HEIGHT,
  countries: countries
    .map((f) => ({
      id: f.properties.ADM0_A3,
      name: f.properties.NAME_NL || f.properties.NAME,
      d: path(f) ?? '',
    }))
    .filter((c) => c.d),
  provinces: provinces.map((f) => {
    const [cx, cy] = projection(geoCentroid(f));
    return {
      id: PROVINCES[f.properties.iso_3166_2],
      d: finePath(f) ?? '',
      cx: Math.round(cx * 10) / 10,
      cy: Math.round(cy * 10) / 10,
    };
  }),
  lakes: lakes
    .map((f) => path(f) ?? '')
    .filter((d) => d),
};

const file = 'src/data/map/europe.json';
writeFileSync(file, JSON.stringify(out));
console.log(
  `${file}: ${out.countries.length} landen, ${out.provinces.length} provincies, ` +
    `${out.lakes.length} meren, ${Math.round(JSON.stringify(out).length / 1024)} kB`,
);
