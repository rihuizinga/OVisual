import type { Kleur, Pandkenmerk, Pandkenmerken } from '../../../pand/typen';

/**
 * De huizen rond de Markt. Gemeten: de breedte van elk huis (BAG) en de hoogte van goot en top aan de pleinkant (AHN, 0,5 meter).
 * Uit de BAG: of er een winkel of horeca in zit. Uit het monumentenregister: de top van Markt 25, 27, 29, 39, 43, 53, 57, 59 en 65.
 * Geschat: de andere toppen (uit bouwjaar en hoe steil ze zijn) en alle kleuren. Welk huis donker met banden is (61) en welk
 * lichtblauw (53) volgt uit een beschrijving van een foto van de eigenaar.
 */
export const VERF = {
  bruin: { muur: [122, 86, 70], stuc: false }, rood: { muur: [146, 82, 64], stuc: false }, donker: { muur: [98, 72, 62], stuc: false },
  creme: { muur: [214, 202, 170], stuc: true }, wit: { muur: [222, 218, 206], stuc: true }, oker: { muur: [204, 172, 114], stuc: true },
  grijs: { muur: [176, 174, 164], stuc: true }, blauw: { muur: [166, 180, 190], stuc: true },
  /** Donkere baksteen met lichte banden. */
  band: { muur: [92, 62, 52], stuc: false },
} as const satisfies Record<string, { muur: Kleur; stuc: boolean }>;

/** Trapgevel, klokgevel, tuitgevel, of een rechte lijst waar niets bovenuit steekt. */
export type Topsoort = 'trap' | 'klok' | 'tuit' | 'lijst';

/** Pand, linker- en rechterkant langs de rij, plek van de gevel, goot, top, soort top, kleur, en of het een winkel of horeca is. */
export type Huis = readonly [
  bag: string, van: number, tot: number, z: number, goot: number, top: number, soort: Topsoort, verf: keyof typeof VERF, winkel: boolean,
];

export interface Huizenrij {
  /** Begin van de rij, in meters vanaf het midden van de Markt, en de draai in graden. */
  plaats: { x: number; z: number; graden: number };
  huizen: readonly Huis[];
}

/** Markt 4 tot en met 62, van links naar rechts gezien vanaf het plein. */
export const NOORD: Huizenrij = {
  plaats: { x: -48.89, z: -11.04, graden: 30.4 },
  huizen: [
    ['0503100000028946', -50.03, -44.06, -0.25, 10.4, 11.7, 'trap', 'bruin', true],
    ['0503100000028945', -44.06, -39.23, -0.18, 11.5, 11.6, 'lijst', 'creme', false],
    ['0503100000014172', -39.23, -33.82, -0.14, 9.3, 9.9, 'lijst', 'rood', true],
    ['0503100000014173', -33.82, -27.58, -0.07, 8.4, 9.8, 'trap', 'wit', true],
    ['0503100000014168', -27.58, -20.68, -0.13, 9.6, 11.7, 'trap', 'donker', true],
    ['0503100000002257', -20.68, -13.35, 0, 12.8, 14.9, 'tuit', 'oker', true],
    ['0503100000002254', -13.35, -8.61, -0.02, 11.7, 12.2, 'lijst', 'rood', true],
    ['0503100000002255', -8.61, -3.21, -0.13, 9.7, 12.3, 'trap', 'bruin', true],
    ['0503100000002248', -0.08, 4.87, 0.02, 9.9, 11.8, 'klok', 'wit', true],
    ['0503100000014271', 4.87, 9.86, -0.06, 10.3, 12.1, 'trap', 'rood', true],
    ['0503100000014260', 9.86, 15.9, -0.29, 9.5, 11.9, 'trap', 'creme', true],
    ['0503100000014261', 15.9, 19.86, -0.48, 9.4, 10.5, 'lijst', 'bruin', true],
    ['0503100000014366', 19.86, 24.2, -0.47, 9.2, 10.4, 'trap', 'wit', true],
    ['0503100000014272', 24.2, 29.59, -0.44, 13.7, 14.2, 'lijst', 'rood', true],
    ['0503100000014273', 29.59, 35.13, -0.5, 12, 12.4, 'lijst', 'grijs', false],
    ['0503100000014268', 35.13, 41.72, -0.43, 10.7, 12.6, 'tuit', 'bruin', true],
    ['0503100000027935', 41.72, 49.13, -0.22, 9.7, 12, 'klok', 'creme', true],
    ['0503100000014265', 49.13, 53.77, -0.15, 11, 11.1, 'lijst', 'rood', true],
    ['0503100000014266', 53.77, 59.16, -0.1, 10.2, 11.5, 'tuit', 'wit', true],
    ['0503100000014270', 59.16, 63.35, -0.02, 11.5, 12.5, 'lijst', 'donker', false],
    ['0503100000014282', 63.35, 67.85, 0.08, 10.7, 12.3, 'tuit', 'oker', false],
  ],
};
/** Markt 85 tot en met 57, van links naar rechts gezien vanaf het plein. */
export const ZUID: Huizenrij = {
  plaats: { x: 65.27, z: -19.02, graden: -145.09 },
  huizen: [
    ['0503100000025567', 0.01, 9.05, -0.05, 7.2, 7.3, 'lijst', 'rood', true],
    ['0503100000025713', 9.05, 14.38, -0.16, 8.1, 9.1, 'lijst', 'wit', true],
    ['0503100000027330', 14.38, 19.8, -0.19, 7, 8.5, 'trap', 'donker', true],
    ['0503100000013224', 19.8, 24.66, -0.16, 7.3, 8.4, 'lijst', 'oker', true],
    ['0503100000013131', 24.66, 28.3, -0.16, 7, 7.4, 'lijst', 'rood', true],
    ['0503100000013143', 28.3, 33.36, -0.17, 11.4, 12.5, 'lijst', 'bruin', true],
    ['0503100000027329', 33.36, 37.28, -0.16, 10.3, 10.9, 'lijst', 'wit', true],
    ['0503100000013141', 37.28, 42.56, -0.33, 8.2, 11, 'trap', 'rood', true],
    ['0503100000013133', 42.56, 48.05, -0.39, 9.5, 10.5, 'lijst', 'creme', true],
    ['0503100000013223', 48.05, 52.51, -0.4, 7.9, 9.4, 'lijst', 'bruin', false],
    ['0503100000025712', 57.2, 62.77, -0.45, 9.8, 11.5, 'lijst', 'band', true],
    ['0503100000002259', 62.77, 66.39, -0.43, 7.1, 8.6, 'klok', 'wit', false],
    ['0503100000025630', 66.39, 71.06, -0.22, 7.2, 9, 'klok', 'bruin', true],
  ],
};
/** Markt 53 tot en met 25, van links naar rechts gezien vanaf het plein. */
export const ZUIDWEST: Huizenrij = {
  plaats: { x: -7.78, z: 31.37, graden: -148.17 },
  huizen: [
    ['0503100000014175', -4.15, -0.06, -0.05, 9.4, 11.7, 'lijst', 'blauw', false],
    ['0503100000014177', -0.06, 8.94, -0.16, 11, 12, 'lijst', 'rood', true],
    ['0503100000014170', 19.32, 25.96, -0.03, 10.4, 13.1, 'klok', 'bruin', true],
    ['0503100000014166', 25.96, 31.78, -0.1, 12.4, 13.6, 'lijst', 'wit', true],
    ['0503100000014165', 31.78, 37.45, -0.08, 10.9, 13.3, 'tuit', 'rood', true],
    ['0503100000014179', 37.45, 42.29, 0, 11.8, 13.3, 'trap', 'creme', true],
    ['0503100000014167', 42.29, 47.87, 0.03, 11.3, 14.1, 'tuit', 'bruin', true],
    ['0503100000014176', 47.87, 51.72, 0.29, 12, 12.3, 'lijst', 'wit', false],
    ['0503100000014171', 51.72, 58.6, 0.31, 10.6, 12.6, 'lijst', 'rood', true],
    ['0503100000014164', 58.6, 64.95, 1.24, 9.6, 11.5, 'lijst', 'grijs', true],
    ['0503100000014178', 64.95, 69.5, 1.39, 13, 13.9, 'lijst', 'bruin', true],
  ],
};
/** Markt 63, 47 en 45: hun gevel staat niet in de rij. Ze krijgen alleen een kleur. */
const ALLEEN_KLEUR: readonly (readonly [bag: string, verf: keyof typeof VERF])[] = [
  ['0503100000013135', 'creme'], ['0503100000014174', 'rood'], ['0503100000014163', 'bruin'],
];
export const RIJEN: readonly Huizenrij[] = [NOORD, ZUID, ZUIDWEST];

const hex = (kleur: Kleur) => `#${kleur.map((deel) => deel.toString(16).padStart(2, '0')).join('')}`;

const kenmerk = (verf: keyof typeof VERF, winkel: boolean): Pandkenmerk => ({
  muur: hex(VERF[verf].muur), muurmateriaal: VERF[verf].stuc ? 'stuc' : 'baksteen', kozijn: 'creme',
  plint: winkel ? 'winkel' : 'voordeur', herkomst: 'geschat',
  ...(verf === 'band' ? { raam: 'statig', banden: true } : { raam: 'grachtenpand' }),
});

/** Zelfde kleuren voor de gewone gebouwen, zodat muur en top bij elkaar horen. */
export const MARKTPANDEN: Pandkenmerken = Object.fromEntries([
  ...RIJEN.flatMap(({ huizen }) => huizen).map(([bag, , , , , , , verf, winkel]) => [bag, kenmerk(verf, winkel)] as const),
  ...ALLEEN_KLEUR.map(([bag, verf]) => [bag, kenmerk(verf, true)] as const),
]);
