// Bijzondere verhoudingen tussen landen bij de start (begin 2024). Spelwaarden:
// bovenop de basis (EU, NAVO, buren) komt dit getal. Gelden in beide richtingen.

export const SPECIAL_RELATIONS: ReadonlyArray<[string, string, number]> = [
  ['RUS', 'UKR', -100],
  ['BLR', 'UKR', -70],
  ['RUS', 'BLR', 70],
  ['RUS', 'SRB', 40],
  ['BLR', 'SRB', 20],
  ['SRB', 'KOS', -60],
  ['TUR', 'GRC', -25],
  ['TUR', 'CYP', -50],
  ['GRC', 'CYP', 30],
  ['RUS', 'HUN', 50],
  ['RUS', 'MDA', -30],
  ['RUS', 'TUR', 50],
  ['ALB', 'KOS', 30],
  ['GBR', 'IRL', 10],
  ['BEL', 'NLD', 15],
  ['LUX', 'NLD', 10],
  ['BEL', 'LUX', 10],
  ['DNK', 'SWE', 10],
  ['DNK', 'NOR', 10],
  ['NOR', 'SWE', 10],
  ['FIN', 'SWE', 10],
  ['EST', 'FIN', 10],
  ['CZE', 'SVK', 15],
  ['POL', 'UKR', 20],
  ['ROU', 'MDA', 30],
];

/** Landen die bij de start tegenover het Westen staan. */
export const HOSTILE_TO_WEST = new Set(['RUS', 'BLR']);

/** Wie bij de start sancties heeft tegen Rusland en Wit-Rusland (en omgekeerd). */
export const STARTING_SANCTIONERS = new Set(
  (
    'AUT BEL BGR CYP CZE DEU DNK ESP EST FIN FRA GRC HRV HUN IRL ITA LTU LUX LVA MLT NLD ' +
    'POL PRT ROU SVK SVN SWE GBR NOR CHE ISL ALB MNE MKD UKR'
  ).split(' '),
);
