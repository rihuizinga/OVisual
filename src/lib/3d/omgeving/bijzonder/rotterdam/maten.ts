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

/** Doorgang in de westgevel, in meters vanaf het midden ervan: hier loopt op de kaart het pad naar de perrons. De maat is geschat. */
export const ZIJINGANG = { langs: 17.1, half: 2.3, hoog: 3.1 } as const;
/** Zo ver vanaf de noordhoek is de westgevel open: daar komt een perron de hal in. */
export const WEST_OPEN_M = 7.5;

/** Zuidwand van de kap: van de westhoek tot waar de hal begint, op de lijn van de kap. */
export const ZUIDWAND_LANG = 100;

/** Donker voetstuk onder de punt: de omtrek komt van de kaart (BGT). Voorbij de voet steekt de punt vrij uit. */
export const VOETSTUK = [
  [117.5, 143.6], [122, 150.4], [123.6, 149.7], [123.4, 146.5], [121.7, 144], [120.8, 142.6],
] as const satisfies readonly Punt2[];
/** Hier staat de steile wand onder de nok op de grond, van de voorgevel tot het voetstuk. */
export const STEILE_WAND = { begin: [105.5, 123.2], eind: [120.9, 146.3] } as const;
/** De vouw tussen hout en staal: recht boven het voetstuk. Hier eindigt ook de brede stalen band. De hoogte is geschat. */
export const PLOOI = [121.3, 26.2, 147.9] as const satisfies Plek3;
/** Zo rond is de punt, in meters. */
export const PUNT_ROND = 1.4;

/** De trap naar de metro voor de houten wand: midden, richting en maat komen van de muurtjes op de kaart (BGT). */
export const METRO = { midden: [109.9, 150.2], graden: 19.6, half: 2.35, lang: 4.9 } as const;

/** Midden van de zeven dakkappen in de grote zijde. */
export const DAKRAMEN = [
  [60.3, 66], [51.7, 80.3], [69.2, 86.8], [54.5, 102.8], [77.8, 106.7], [91.2, 114], [69.7, 120.1],
] as const satisfies readonly Punt2[];

type Lijn = readonly [van: Punt2, tot: Punt2];
/** Gemeten goten: ondiepe geulen die het dak in lange banen verdelen. */
export const GOTEN: Readonly<Record<'groot' | 'laag' | 'strook' | 'plat', readonly Lijn[]>> = {
  groot: [[[64.4, 61.8], [59.6, 139.2]], [[83.8, 93.2], [80.7, 154]], [[101.3, 123.9], [99.4, 157]]],
  laag: [[[70.7, 67.1], [112.8, 69]], [[87.6, 91.2], [115.1, 93.2]], [[106.2, 122.5], [118.6, 122.6]]],
  strook: [[[5.7, 63.4], [43, 53.2]], [[16.9, 91.6], [40.6, 83.5]], [[28, 116.8], [39.5, 113]]],
  plat: [[[54.5, 35.3], [119.1, 15.3]], [[58.8, 47.7], [120.9, 27.2]]],
};

/** Schuin glazen dak op het plein, vermoedelijk boven de ingang van de fietsenstalling: hoeken en helling zijn gemeten. */
export const GLASDAK = {
  hoeken: [[50.6, 180.3], [64, 172], [77.3, 194.4], [64.8, 202]] as const satisfies readonly Punt2[],
  hoogte: (x: number, z: number) => 0.0631 * x + 0.1011 * z - 20.11,
} as const;

/** Haltekappen naast de hal, van kop tot kop door het midden. Plek, lengte en hoogte zijn gemeten; hoe ze eruitzien is geschat. */
export const HALTEKAPPEN: readonly Lijn[] = [
  [[126.9, 114.8], [128.9, 130.8]], [[134.5, 115], [136, 129]], [[143, 113], [144.9, 129.5]], [[147.2, 113], [149, 133]],
  [[150.8, 113], [152.2, 127]], [[130.8, 143.5], [132.9, 159]], [[137, 143], [139.3, 157.5]], [[146.8, 141], [148.8, 157.5]],
  [[153.2, 141], [155.6, 155.5]],
];
export const HALTEKAP = { half: 1.1, dak: 2.85, dik: 0.16, stijlen: 4 } as const;

/** Zo dik is het dak: het plafond ligt zoveel lager dan de bovenkant. */
export const DIK_M = 0.8;
/** Het dak links van de grote zijde loopt langzaam af naar de voet. */
export const STROOK = doorPunten(HOEK.nok, HOEK.knikWest, HOEK.voet);
/** Bovenkant van de strook met deuren, en het midden van elke ingang als deel van de voorgevel. De precieze plek is geschat. */
export const DEURSTROOK_M = 3.1;
export const INGANGEN = [0.1, 0.27, 0.44, 0.61] as const;

/** Grote vlekken zonnepanelen op de kap: midden en halve maat, in meters langs en dwars op het spoor. De plek is geschat. */
export const PANEELVLEKKEN = [
  [34, 26, 24, 22], [58, 46, 22, 20], [76, 22, 16, 12], [122, 20, 26, 16], [142, 40, 18, 17], [198, 30, 22, 24], [220, 52, 16, 26],
  [70, 100, 26, 13], [100, 86, 20, 16], [166, 102, 20, 13], [188, 90, 16, 12],
] as const;
