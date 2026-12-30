import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import type { Sport } from './maaksel';
import lijst from './velden.json' with { type: 'json' };

/** Alles op de campus staat in meters rond het station: x oost, z zuid. */
export const HOEK: Coordinaat = { lat: 52.0066680908203, lng: 4.35638904571533 };

/** EWI, Mekelweg 4: twee smalle schijven tegen elkaar aan. Omtrek en hoogte uit OpenStreetMap, kleuren naar foto's van Mapillary. */
export const EWI = {
  /** Hoeken vanaf het noordwesten, met de klok mee. */
  rood: [[1153, 849.9], [1161.9, 846.1], [1189.3, 909.2], [1180.3, 913.1]],
  blauw: [[1155, 835.6], [1163.7, 831.9], [1188.5, 889.8], [1179.6, 893.6]],
  /** Boven de kantoren zit een terugliggende donkere laag, met daarop een dak dat uitsteekt. */
  kantoren: 79, terug: 86, top: 90,
} as const satisfies Record<string, readonly Punt[] | number>;

/** Studentenflat SW2 aan de Stieltjesweg, 22 lagen. */
export const SW2: readonly Punt[] = [
  [1388.7, 713.9], [1380.2, 694.1], [1393.5, 688.4], [1394, 689.6], [1396.5, 688.5], [1396.1, 687.4], [1425.4, 674.7],
  [1433.9, 694.5], [1423.8, 698.8], [1423.3, 697.7], [1420.8, 698.8], [1421.2, 699.9],
];
export const SW2_HOOG = 63;

/** Het midden waar de maten van de bibliotheek vanaf gaan. */
const BIEB: Punt = [1289, 458.4];
const bieb = (x: number, z: number): Punt => [BIEB[0] + x, BIEB[1] + z];
/** De rand van het grasdak volgens de BAG. Tussen de twee punten in het westen ligt de trap. */
export const GRASDAK: readonly Punt[] = [
  bieb(-36.1, -8.1), bieb(-35.5, -10.8), bieb(52.4, -70.9), bieb(54, -47.7), bieb(58.8, 18.1), bieb(7.2, 26.2), bieb(-48.1, 43.2),
  bieb(-44.9, 30), bieb(-4.1, -9.9), bieb(-0.1, -10.9), bieb(1.7, -18.4), bieb(-2.3, -16.6),
];
/** Het dak loopt van de grond in het westen op naar het oosten, met ongeveer vijftien procent. */
export const dakhoogte = ([x]: Punt) => 0.25 + Math.max(0, x - BIEB[0] + 48.1) * 0.152;
export const KEGEL = { midden: bieb(20, -10.5), onder: 12, boven: 6.6, rand: 26, top: 42 } as const;
/** De trap tussen de twee punten van het dak: links en rechts onderaan, en links en rechts bij de deur. */
export const TRAP = {
  onder: [bieb(-36.1, -8.1), bieb(-44.9, 30)], deur: [bieb(-2.3, -16.6), bieb(-4.1, -9.9)], treden: 15, hoog: 2.55, deel: 0.45,
} as const;

/** Sportvelden uit OpenStreetMap: soort, midden, richting van de lange kant in graden, lengte en breedte. */
export interface Veld { sport: Sport; x: number; z: number; hoek: number; lang: number; breed: number }
export const VELDEN: readonly Veld[] = (lijst as [Sport, number, number, number, number, number][])
  .map(([sport, x, z, graden, lang, breed]) => ({ sport, x, z, hoek: (graden * Math.PI) / 180, lang, breed }));

/** Honkbal: het gras, de thuisplaat en de richting van de lijn naar het eerste honk. */
export const HONKBAL: readonly { gras: readonly Punt[]; thuis: Punt; hoek: number }[] = [
  {
    gras: [
      [1381.5, 1549.3], [1417.2, 1644.1], [1433, 1651.1], [1520.9, 1587.1], [1502.1, 1564.1], [1480.8, 1549.5], [1465.6, 1543.2],
      [1449.9, 1538.5], [1430.7, 1537.1], [1406.3, 1539.9],
    ],
    thuis: [1430, 1641], hoek: -0.5,
  },
  {
    gras: [
      [1527, 1491.7], [1463.3, 1519.6], [1469.2, 1535.7], [1480.8, 1549.5], [1501.1, 1560.8], [1522.3, 1564.5], [1536.2, 1562.8],
      [1553.4, 1555.8],
    ],
    thuis: [1525, 1497], hoek: 2.73,
  },
];
