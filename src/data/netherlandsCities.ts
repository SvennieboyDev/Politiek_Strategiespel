// Grote Nederlandse steden. Inwoners per gemeente op 1 januari 2024, afgerond op
// duizendtallen (CBS StatLine, "Bevolking per gemeente"; uit bekende publicaties,
// niet rechtstreeks uit de database). Coördinaten: centrum van de stad.

export interface CityData {
  region: string;
  name: string;
  lon: number;
  lat: number;
  population: number;
  capital?: boolean;
}

const c = (region: string, name: string, lon: number, lat: number, thousands: number, capital = false): CityData => ({
  region,
  name,
  lon,
  lat,
  population: thousands * 1000,
  capital,
});

export const NL_CITIES: readonly CityData[] = [
  c('noord-holland', 'Amsterdam', 4.9, 52.373, 931, true),
  c('zuid-holland', 'Rotterdam', 4.479, 51.922, 664),
  c('zuid-holland', 'Den Haag', 4.3, 52.078, 566),
  c('utrecht', 'Utrecht', 5.121, 52.091, 374),
  c('noord-brabant', 'Eindhoven', 5.478, 51.441, 243),
  c('groningen', 'Groningen', 6.566, 53.219, 238),
  c('noord-brabant', 'Tilburg', 5.087, 51.561, 227),
  c('flevoland', 'Almere', 5.215, 52.371, 222),
  c('noord-brabant', 'Breda', 4.776, 51.589, 186),
  c('gelderland', 'Nijmegen', 5.853, 51.842, 182),
  c('gelderland', 'Apeldoorn', 5.969, 52.211, 166),
  c('gelderland', 'Arnhem', 5.911, 51.985, 166),
  c('noord-holland', 'Haarlem', 4.646, 52.381, 164),
  c('overijssel', 'Enschede', 6.893, 52.221, 161),
  c('utrecht', 'Amersfoort', 5.387, 52.156, 161),
  c('noord-holland', 'Hoofddorp', 4.69, 52.303, 161),
  c('noord-holland', 'Zaandam', 4.826, 52.439, 159),
  c('noord-brabant', "'s-Hertogenbosch", 5.304, 51.699, 159),
  c('overijssel', 'Zwolle', 6.094, 52.516, 132),
  c('zuid-holland', 'Leiden', 4.493, 52.16, 128),
  c('zuid-holland', 'Zoetermeer', 4.494, 52.058, 127),
  c('fryslan', 'Leeuwarden', 5.8, 53.201, 127),
  c('limburg', 'Maastricht', 5.691, 50.851, 123),
  c('gelderland', 'Ede', 5.664, 52.04, 122),
  c('zuid-holland', 'Dordrecht', 4.669, 51.813, 121),
  c('noord-holland', 'Alkmaar', 4.748, 52.632, 111),
  c('drenthe', 'Emmen', 6.906, 52.786, 108),
  c('zuid-holland', 'Delft', 4.357, 52.012, 105),
  c('limburg', 'Venlo', 6.172, 51.371, 103),
  c('overijssel', 'Deventer', 6.163, 52.255, 102),
  c('noord-brabant', 'Helmond', 5.661, 51.481, 94),
  c('noord-brabant', 'Oss', 5.518, 51.765, 93),
  c('noord-holland', 'Hilversum', 5.177, 52.223, 92),
  c('fryslan', 'Sneek', 5.658, 53.033, 90),
  c('limburg', 'Heerlen', 5.981, 50.888, 87),
  c('flevoland', 'Lelystad', 5.475, 52.518, 83),
  c('noord-brabant', 'Roosendaal', 4.465, 51.531, 78),
  c('zuid-holland', 'Gouda', 4.709, 52.012, 74),
  c('drenthe', 'Assen', 6.563, 52.993, 69),
  c('drenthe', 'Hoogeveen', 6.478, 52.723, 56),
  c('fryslan', 'Drachten', 6.098, 53.107, 56),
  c('noord-holland', 'Den Helder', 4.76, 52.956, 56),
  c('zeeland', 'Terneuzen', 3.828, 51.336, 55),
  c('zeeland', 'Middelburg', 3.611, 51.499, 50),
  c('zeeland', 'Vlissingen', 3.573, 51.442, 45),
  c('zeeland', 'Goes', 3.889, 51.504, 39),
];
