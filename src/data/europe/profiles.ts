// Startcijfers van de Europese landen (behalve Nederland, zie netherlands.ts).
// Peiljaar 2023, afgerond. Bedragen omgerekend naar euro.
//
// Bronnen (uit bekende publicaties, niet rechtstreeks uit een database; controleer
// bij twijfel): Eurostat (bevolking, bbp, werkloosheid, HICP-inflatie, overheids-
// schuld, saldo en uitgaven), IMF World Economic Outlook voor landen buiten de EU,
// OESO/Eurostat voor zelfstandigen en leeftijdsopbouw, en de belastingdiensten van
// de landen (OESO Tax Database) voor tarieven. Belastingtarieven zijn vereenvoudigd
// tot één representatief tarief per belasting.
//
// De leiders zijn verzonnen namen: in dit spel besturen bots (en later vrienden)
// de landen, niet de echte regeringsleiders.
//
// Kolommen:
//  id, naam, leider,
//  bevolking (mln), bbp (€ mld), werkloosheid %, inflatie %, schuld % bbp,
//  saldo % bbp (negatief = tekort), overheidsuitgaven % bbp,
//  inkomstenbelasting %, werkgeverspremies %, winstbelasting %, btw %,
//  vermogensbelasting %, erfbelasting %,
//  zelfstandigen % van werkenden, 65+ % van bevolking, 0-17 % van bevolking,
//  progressiviteit (0-1), EU, NAVO,
//  wetten: homohuwelijk, abortus, euthanasie, softdrugs, doodstraf, dienstplicht,
//          kernenergie, pensioenleeftijd, minimumloon (optie-indexen, zie laws.ts)

export interface CountryProfile {
  id: string;
  name: string;
  leader: string;
  population: number;
  gdp: number;
  unemployment: number;
  inflation: number;
  debt: number;
  balance: number;
  spending: number;
  taxes: { income: number; socialPremiums: number; corporate: number; vat: number; wealth: number; inheritance: number };
  selfEmployed: number;
  elderly: number;
  young: number;
  progressive: number;
  eu: boolean;
  nato: boolean;
  laws: string;
}

type Row = [
  string, string, string,
  number, number, number, number, number, number, number,
  number, number, number, number, number, number,
  number, number, number, number, 0 | 1, 0 | 1, string,
];

const ROWS: Row[] = [
  ['ALB', 'Albanië', 'Arben Hoxha', 2.8, 21, 11.0, 4.8, 59, -1.3, 28, 13, 15, 15, 20, 0, 0, 32, 17, 20, 0.35, 0, 1, '020000001'],
  ['AUT', 'Oostenrijk', 'Markus Gruber', 9.1, 477, 5.1, 7.8, 78, -2.6, 52, 30, 21, 24, 20, 0, 0, 11, 20, 18, 0.6, 1, 0, '221002000'],
  ['BEL', 'België', 'Pieter Claes', 11.8, 584, 5.5, 2.3, 105, -4.4, 55, 40, 25, 25, 21, 0, 10, 14, 20, 20, 0.75, 1, 1, '222100102'],
  ['BGR', 'Bulgarije', 'Stefan Petrov', 6.45, 94, 4.3, 8.6, 23, -2.0, 39, 10, 19, 10, 20, 0, 0, 10, 23, 17, 0.3, 1, 1, '020000201'],
  ['BIH', 'Bosnië en Herzegovina', 'Emir Hodžić', 3.2, 25, 13.0, 6.1, 28, -0.5, 40, 10, 15, 10, 17, 0, 0, 20, 18, 18, 0.3, 0, 0, '020000001'],
  ['BLR', 'Wit-Rusland', 'Viktar Kavalenka', 9.2, 66, 3.5, 5.0, 37, -1.5, 40, 13, 34, 20, 20, 0, 0, 5, 17, 20, 0.2, 0, 0, '020012201'],
  ['CHE', 'Zwitserland', 'Andrea Keller', 8.8, 810, 4.1, 2.1, 38, 0.0, 33, 25, 7, 20, 8.1, 0.4, 2, 13, 19, 19, 0.65, 0, 0, '221102100'],
  ['CYP', 'Cyprus', 'Andreas Georgiou', 0.93, 30, 5.8, 3.9, 77, 2.0, 40, 20, 12, 12.5, 19, 0, 0, 12, 17, 19, 0.4, 1, 0, '120002001'],
  ['CZE', 'Tsjechië', 'Tomáš Dvořák', 10.9, 305, 2.6, 12.0, 44, -3.7, 43, 15, 34, 19, 21, 0, 0, 16, 21, 19, 0.55, 1, 1, '120100201'],
  ['DEU', 'Duitsland', 'Katrin Hoffmann', 84.5, 4121, 3.0, 6.0, 63, -2.5, 49, 30, 20, 30, 19, 0, 15, 9, 22, 17, 0.65, 1, 1, '221101012'],
  ['DNK', 'Denemarken', 'Mette Lund', 5.95, 380, 5.1, 3.4, 30, 3.3, 45, 38, 1, 22, 25, 0, 15, 8, 20.5, 20, 0.8, 1, 1, '220002010'],
  ['ESP', 'Spanje', 'Javier Morales', 48.1, 1462, 12.2, 3.4, 107, -3.6, 46, 30, 30, 25, 21, 0.2, 10, 15, 20.5, 17, 0.65, 1, 1, '222100111'],
  ['EST', 'Estland', 'Kristjan Tamm', 1.37, 38, 6.4, 9.1, 20, -2.8, 40, 20, 34, 20, 22, 0, 0, 10, 21, 19, 0.55, 1, 1, '220002001'],
  ['FIN', 'Finland', 'Aino Virtanen', 5.6, 277, 7.2, 4.3, 77, -2.7, 55, 30, 22, 20, 24, 0, 10, 12, 23.5, 19, 0.75, 1, 1, '220002200'],
  ['FRA', 'Frankrijk', 'Julien Moreau', 68.2, 2822, 7.3, 5.7, 110, -5.5, 57, 30, 30, 25, 20, 0.1, 20, 12, 21.5, 21, 0.7, 1, 1, '220000202'],
  ['GBR', 'Verenigd Koninkrijk', 'Edward Hughes', 68.3, 3150, 4.0, 7.3, 98, -6.0, 44, 20, 13.8, 25, 20, 0, 40, 14, 19, 21, 0.65, 0, 1, '220000202'],
  ['GRC', 'Griekenland', 'Nikos Papadakis', 10.4, 220, 11.1, 4.2, 162, -1.3, 49, 22, 22, 22, 24, 0, 5, 30, 23.5, 16, 0.45, 1, 1, '120002011'],
  ['HRV', 'Kroatië', 'Ivana Horvat', 3.85, 76, 6.1, 8.4, 63, -0.9, 46, 20, 16.5, 18, 25, 0, 4, 11, 23, 18, 0.4, 1, 1, '120000001'],
  ['HUN', 'Hongarije', 'László Szabó', 9.6, 197, 4.1, 17.0, 73.5, -6.7, 49, 15, 13, 9, 27, 0, 0, 11, 20.5, 18, 0.3, 1, 1, '120000201'],
  ['IRL', 'Ierland', 'Siobhán Byrne', 5.3, 510, 4.3, 5.2, 43, 1.5, 22, 20, 11, 12.5, 23, 0, 33, 13, 15.5, 23, 0.7, 1, 0, '220000002'],
  ['ISL', 'IJsland', 'Gunnar Jónsson', 0.39, 26, 3.4, 8.7, 61, -2.0, 44, 31.5, 6, 20, 24, 0, 10, 12, 15, 22, 0.8, 0, 1, '220000010'],
  ['ITA', 'Italië', 'Giulia Romano', 59.0, 2128, 7.7, 5.9, 137, -7.2, 55, 25, 30, 24, 22, 0.1, 4, 21, 24, 15.5, 0.5, 1, 1, '120000010'],
  ['KOS', 'Kosovo', 'Driton Berisha', 1.6, 9.4, 11.0, 4.9, 17, -0.2, 30, 10, 5, 10, 18, 0, 0, 20, 10, 26, 0.35, 0, 0, '020000001'],
  ['LTU', 'Litouwen', 'Rūta Kazlauskienė', 2.86, 72, 6.9, 8.7, 37, -0.7, 37, 20, 1.8, 15, 21, 0, 0, 12, 20.5, 18, 0.45, 1, 1, '020002001'],
  ['LUX', 'Luxemburg', 'Claude Weber', 0.66, 80, 5.2, 2.9, 25, -0.8, 45, 30, 12, 25, 17, 0, 0, 9, 15, 20, 0.75, 1, 1, '222200002'],
  ['LVA', 'Letland', 'Jānis Bērziņš', 1.88, 40, 6.5, 9.1, 43, -2.4, 40, 20, 23.6, 20, 21, 0, 0, 12, 21.5, 19, 0.4, 1, 1, '120002001'],
  ['MDA', 'Moldavië', 'Elena Rusu', 2.5, 15, 4.6, 13.4, 35, -5.2, 40, 12, 24, 12, 20, 0, 0, 25, 15, 20, 0.3, 0, 0, '020002001'],
  ['MKD', 'Noord-Macedonië', 'Goran Stojanovski', 1.83, 14, 13.0, 9.4, 55, -4.6, 37, 10, 0, 10, 18, 0, 0, 13, 16, 20, 0.35, 0, 1, '020000001'],
  ['MLT', 'Malta', 'Joseph Camilleri', 0.55, 20, 2.7, 5.6, 50, -4.5, 38, 25, 10, 35, 18, 0, 0, 14, 19, 16, 0.45, 1, 0, '200200001'],
  ['MNE', 'Montenegro', 'Milo Vuković', 0.62, 6.9, 13.0, 8.6, 60, 0.5, 42, 9, 10, 15, 21, 0, 0, 20, 17, 21, 0.35, 0, 1, '120000001'],
  ['NOR', 'Noorwegen', 'Ingrid Haugen', 5.5, 450, 3.6, 5.5, 44, 1.0, 46, 22, 14.1, 22, 25, 1.0, 0, 6, 18.5, 21, 0.8, 0, 1, '220002010'],
  ['POL', 'Polen', 'Agnieszka Nowak', 36.8, 750, 2.8, 10.9, 49.6, -5.1, 47, 12, 20, 19, 23, 0, 3, 19, 19.5, 18, 0.4, 1, 1, '010000201'],
  ['PRT', 'Portugal', 'João Ferreira', 10.5, 266, 6.5, 5.3, 98, 1.2, 43, 25, 23.75, 21, 23, 0, 0, 16, 24, 16, 0.65, 1, 1, '222100001'],
  ['ROU', 'Roemenië', 'Andrei Popescu', 19.0, 324, 5.6, 9.7, 49, -6.6, 39, 10, 2.25, 16, 19, 0, 0, 13, 19.5, 19, 0.3, 1, 1, '020000201'],
  ['RUS', 'Rusland', 'Dmitri Sokolov', 146, 1860, 3.2, 5.9, 19, -2.3, 36, 13, 30, 20, 20, 0, 0, 7, 17, 21, 0.15, 0, 0, '020002201'],
  ['SRB', 'Servië', 'Marko Jovanović', 6.6, 70, 9.4, 12.4, 52, -2.2, 42, 10, 15.15, 15, 20, 0, 1.5, 20, 21.5, 18, 0.3, 0, 0, '020000001'],
  ['SVK', 'Slowakije', 'Martin Kováč', 5.43, 122, 5.8, 11.0, 56, -5.2, 45, 19, 35, 21, 20, 0, 0, 15, 18, 19, 0.4, 1, 1, '020000201'],
  ['SVN', 'Slovenië', 'Maja Novak', 2.12, 63, 3.7, 7.2, 69, -2.5, 47, 26, 16.1, 19, 22, 0, 5, 11, 21.5, 19, 0.55, 1, 1, '220000201'],
  ['SWE', 'Zweden', 'Erik Lindqvist', 10.55, 540, 7.7, 5.9, 31, -0.6, 49, 32, 31.42, 20.6, 25, 0, 0, 9, 20.5, 21.5, 0.85, 1, 0, '220002210'],
  ['TUR', 'Turkije', 'Mehmet Yılmaz', 85.4, 1030, 9.4, 54.0, 29, -5.2, 34, 20, 15.5, 25, 20, 0, 5, 27, 10, 26, 0.25, 0, 1, '020002201'],
  ['UKR', 'Oekraïne', 'Olena Kovalenko', 37.0, 165, 19.0, 12.9, 84, -15.0, 45, 18, 22, 18, 20, 0, 0, 15, 18, 18, 0.4, 0, 0, '020002101'],
];

export const PROFILES: readonly CountryProfile[] = ROWS.map((r) => ({
  id: r[0],
  name: r[1],
  leader: r[2],
  population: r[3] * 1e6,
  gdp: r[4] * 1e9,
  unemployment: r[5] / 100,
  inflation: r[6] / 100,
  debt: r[7] / 100,
  balance: r[8] / 100,
  spending: r[9] / 100,
  taxes: {
    income: r[10] / 100,
    socialPremiums: r[11] / 100,
    corporate: r[12] / 100,
    vat: r[13] / 100,
    wealth: r[14] / 100,
    inheritance: r[15] / 100,
  },
  selfEmployed: r[16] / 100,
  elderly: r[17] / 100,
  young: r[18] / 100,
  progressive: r[19],
  eu: r[20] === 1,
  nato: r[21] === 1,
  laws: r[22],
}));
