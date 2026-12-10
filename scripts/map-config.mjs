// Instellingen voor scripts/build-map.mjs: welke landen speelbaar zijn en hoe
// hun bestuurlijke eenheden (Natural Earth admin-1) tot regio's worden gegroepeerd.

export const WIDTH = 1600;
export const HEIGHT = 1300;
/** Zichtbaar gebied in lengte- en breedtegraden. */
export const VIEW = { west: -25, east: 45, south: 33, north: 71 };
export const ROTATE = [-10, -52];

/** Speelbare landen (ISO 3166-1 alpha-3, zoals ADM0_A3 in Natural Earth). */
export const PLAYABLE = (
  'ALB AUT BEL BGR BIH BLR CHE CYP CZE DEU DNK ESP EST FIN FRA GBR GRC HRV HUN IRL ' +
  'ISL ITA KOS LTU LUX LVA MDA MKD MLT MNE NLD NOR POL PRT ROU RUS SRB SVK SVN SWE TUR UKR'
).split(' ');

/**
 * Landen met (te) veel kleine eenheden: die groeperen we op het veld `region`
 * (bijvoorbeeld de Franse régions of de Italiaanse regioni).
 */
export const GROUP_BY_REGION = new Set([
  'ESP', 'FRA', 'GBR', 'HUN', 'ITA', 'LVA', 'MKD', 'MLT', 'PRT', 'RUS', 'SVN', 'KOS', 'IRL',
]);

/** Eenheden die we overslaan: overzeese gebieden en dergelijke. */
export function skipUnit(p) {
  if (p.adm0_a3 === 'FRA' && p.type_en === 'Overseas department') return true;
  if (p.adm0_a3 === 'NOR' && p.type_en === 'Territory') return true;
  if (p.adm0_a3 === 'NLD' && p.type_en === 'Special Municipality') return true;
  if (p.adm0_a3 === 'GRC' && p.type_en === 'Autonomous Monastic State') return true;
  return false;
}

/** De Nederlandse provincies houden hun bestaande id's (zie src/data/netherlands.ts). */
export const NL_PROVINCES = {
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

/** Maakt een eenvoudige, leesbare id van een naam. */
export function slug(name) {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
