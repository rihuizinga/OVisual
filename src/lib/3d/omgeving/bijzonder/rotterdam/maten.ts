import type { Plek3 } from '../../pand/bouwer';
import type { Standplaats } from '../markt/neerzetten';
import type { Punt2 } from '../markt/vorm/typen';

/**
 * Station Rotterdam Centraal (Team CS), BAG 0599100100004981 en 0599100100007430.
 * Gemeten op de hoogtekaart (AHN, 0,5 meter): het dak bestaat uit platte vlakken, die op zo'n 5 centimeter passen.
 * Zie docs/stations/rotterdam-centraal.md.
 *
 * In meters vanaf het stationspunt: x naar het oosten, z naar het zuiden en y omhoog, met de straat voor de ingang op 0.
 */
export const ROTTERDAM: Standplaats = { PLEK: { lat: 51.9249992370605, lng: 4.46888875961304 }, KIJKT_NAAR: 180 };

/** Plat vlak: de hoogte op elke plek. */
export type Helling = (x: number, z: number) => number;

/** Het vlak door drie punten. */
export function doorPunten([ax, ay, az]: Plek3, [bx, by, bz]: Plek3, [cx, cy, cz]: Plek3): Helling {
  const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
  const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  return (x, z) => ay - (nx * (x - ax) + nz * (z - az)) / ny;
}

/** Hoeken van de hal. De punt wijst naar het zuidoosten; de nok loopt van `nok` naar `punt`. */
export const HOEK = {
  nok: [43.2, 16.5, 24.9], punt: [133.5, 31.7, 166], voet: [38.9, 10, 146.7],
  knikWest: [3, 15, 67.9], wang: [17.5, 12.9, 99.6], teen: [-9.4, 4.6, 73.6],
  knikOost: [112.8, 16.6, 68.7], achterOost: [130.5, 16.6, 60.5], schouder: [122.1, 3.8, 146.1], zoom: [-7, 16.7, 41.5],
} as const satisfies Record<string, Plek3>;

/** De grote zijde boven de ingang, en de lage zijde die naar de grond vouwt. */
export const GROOT = doorPunten(HOEK.nok, HOEK.punt, HOEK.voet);
export const LAAG = doorPunten(HOEK.nok, HOEK.knikOost, HOEK.schouder);

/** De kap over de sporen: een rechthoek vanaf de noordwesthoek, `langs` het spoor en `dwars` erop. */
export const KAP = { hoek: [-154.1, -46.2], langs: [0.9485, -0.3167], dwars: [0.3167, 0.9485], lang: 248, diep: 158.5, dak: 16.6 } as const;
/** Het golvende deel van de kap ligt binnen een vlakke rand. */
export const GOLF = { van: 6, tot: 241, voor: 1, achter: 122.5, dal: 16.65, top: 17.5, breed: 5.465 } as const;

/** Plek op de kap: zoveel meter langs het spoor en zoveel er dwars op. */
export const opKap = (langs: number, dwars: number): Punt2 => [
  KAP.hoek[0] + langs * KAP.langs[0] + dwars * KAP.dwars[0], KAP.hoek[1] + langs * KAP.langs[1] + dwars * KAP.dwars[1],
];

/** De glazen voorgevel staat naar binnen, onder het dak; de lijn komt van de kaart (BAG). */
export const VOORGEVEL = [[44.5, 143.3], [105.5, 123.2]] as const satisfies readonly Punt2[];
export const WESTGEVEL = [[8.1, 54.1], [17.5, 82.9], [44.5, 143.3]] as const satisfies readonly Punt2[];

/** Midden van de zeven dakramen in de grote zijde. */
export const DAKRAMEN = [
  [60.3, 66], [51.7, 80.3], [69.2, 86.8], [54.5, 102.8], [77.8, 106.7], [91.2, 114], [69.7, 120.1],
] as const satisfies readonly Punt2[];
