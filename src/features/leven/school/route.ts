import { ligtIn, type Omtrek, type Punt, type Ruimte } from './bouw';

export type Bestemming = Punt & { naam: string; hoek: number };
export type Plek = { naam: string; actie: string };
export interface Stuur {
  opzij: number; vooruit: number; draai: number; kijk: number; pauze: boolean;
  terug?: () => void;
  plat: boolean; doel?: Bestemming;
}

/** Tot hier loopt de wereld om de school. */
export const OMTREK: Record<'W' | 'K', Omtrek> = {
  W: { x1: -36, z1: -52, x2: 126, z2: 48 },
  K: { x1: -56, z1: -45, x2: 42, z2: 24 },
};

const WEST: readonly Ruimte[] = [
  ['Entree', 0, 0, 19, -9.2], ['Kapel', -33.5, 15, -6, 45], ['Weg naar de kapel', -12, 24, 32, 38], ['Weg naar de kapel', 20.5, 4, 32, 30],
  ['Weg naar de kapel', 21.1, -5.9, 24.5, 6], ['Leslokaal', 0, -9.2, 8.5, -18], ['Gang', 8.5, -9.2, 11.5, -46.5],
  ['Talen', 27.9, 0, 36.3, -5.9], ['Medewerkerskamer', 47.4, 0, 69.5, -5.9], ['Lab', 73.7, 1.8, 80.6, -5.9],
  ['Robotica', 80.6, 1.8, 88.8, -5.9], ['Gang', 19, -5.9, 73.7, -9.2], ['Hal van Stanislas', 47.4, -9.2, 73.7, -24.4],
  ['Gang', 57, -24.4, 60.3, -46.5], ['Bibliotheek', 26.6, -27, 57, -46], ['Aula', 60.3, -24.7, 73.4, -47.3],
  ['Groene hal', 88, -5.9, 99.9, -22.3], ['Plantenhal', 73.7, -5.9, 88, -22.3], ['Muziek', 73.7, -22.3, 80.6, -31.1],
  ['Halve maan', 79, -22.3, 90, -37],
];
const KRAKEEL: readonly Ruimte[] = [
  ['Werkplaats', -5.6, 0, 5.8, -17.9], ['Gang', -16, -17.9, 35.9, -20.7], ['Houtwerkplaats', -16, 0, -5.6, -17.9],
  ['Onderbouw', 8.1, 0, 17.5, -17.9], ['Autotechniek', 16.6, -20.7, 31.4, -37.2], ['Metaal', -27.9, -20.7, -5.8, -37.2],
  ['Pootstraat', -56, -45, -43, 24], ['Binnenplaats', -43, 24, 42, 0],
];

const [LINKS, ACHTER] = [Math.PI / 2, Math.PI];
const naar = (naam: string, x: number, z: number, hoek = 0): Bestemming => ({ naam, x, z, hoek });

export const school = [
  naar('Schoolplein', 8.2, 12), naar('Entree', 8.2, -2), naar('Leslokaal', 7.2, -10.2, LINKS), naar('Hal van Stanislas', 58, -11),
  naar('Medewerkerskamer', 58.4, -5, ACHTER), naar('Aula', 63.4, -26, -0.4), naar('Bibliotheek', 55.6, -30, LINKS),
  naar('Plantenhal', 75.4, -12, LINKS * 3), naar('Groene hal', 89.5, -15.7, LINKS * 3), naar('Talen', 30, -5, ACHTER),
  naar('Lab', 75.5, -5.1, ACHTER), naar('Robotica', 83, -5.1, ACHTER), naar('Muziek', 76, -23.2), naar('Halve maan', 84.7, -23.2),
  naar('Kapel', -9.5, 31.5, LINKS),
];
export const reparatie = [
  naar('Pootstraat', -51, 8.5, -1.9), naar('Binnenplaats', -2, 7), naar('Werkplaats', 0, -3),
  naar('Houtwerkplaats', -9.2, -14.6, 0), naar('Onderbouw', 12.8, -17, ACHTER), naar('Autotechniek', 24, -22),
  naar('Metaal', -14, -22),
];

/** Waar je iets kunt doen, met de afstand waarop het nog kan. */
const DOEN: readonly [ruimte: string, actie: string, x: number, z: number, ver: number][] = [
  ['Medewerkerskamer', 'Koffiepauze', 50.5, -2.6, 2.4], ['Leslokaal', 'Voor de klas', 4.5, -16.5, 2.8], ['Aula',
    'Broodje kopen', 69.2, -28.4, 2.6],
  ['Kapel', 'Even uitrusten', -18, 30, 4.5], ['Bibliotheek', 'Boek lezen', 47, -32, 4], ['Robotica', 'Robot besturen', 84.5, -2, 2.8],
  ['Muziek', 'Maat vullen', 76.2, -26.5, 2.4], ['Lab', 'Licht mengen', 77, -2.2, 2.6], ['Werkplaats', 'Radio repareren', 2.6, -9, 2.4],
];

/** Je begint op straat of op het plein. Kom je uit de stad, dan sta je net binnen de deur. */
export const start = (techniek: boolean, stad: boolean): Bestemming => stad
  ? techniek ? naar('Werkplaats', 0, -1.6) : naar('Entree', 8.25, -1.6)
  : techniek ? naar('Pootstraat', -51, 8.5, -1.9) : naar('Schoolplein', 8.25, 14);

/** Je stapt de voordeur uit. De kapel ligt ook buiten deze muur, maar daar kom je binnendoor. */
export const buiten = (techniek: boolean, { x, z }: Punt) => z > 0.5 && z < 4 && Math.abs(x - (techniek ? 0 : 8.25)) < 9;

export function waar(p: Punt, techniek: boolean): Plek {
  const naam = (techniek ? KRAKEEL : WEST).find((ruimte) => ligtIn(ruimte, p))?.[0] ?? (techniek ? 'Binnenplaats' : 'Schoolplein');
  const actie = DOEN.find(([ruimte, , x, z, ver]) => ruimte === naam && Math.hypot(p.x - x, p.z - z) < ver)?.[1] ?? '';
  return { naam, actie };
}
