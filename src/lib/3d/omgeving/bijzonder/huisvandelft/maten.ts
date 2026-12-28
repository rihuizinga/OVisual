import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import type { Gevelnaam } from './typen';

/**
 * Huis van Delft, Houttuinen 6, BAG 0503100000036823. Gemeten: de omtrek met de plek van de stijlen (BAG) en het dak op
 * 20,6 meter (Kadaster 3D). De getrapte daklijn staat in `kruinen.ts`.
 * Alles in meters vanaf de zuidoosthoek: x oost, z zuid.
 */
export const HOEK: Coordinaat = { lat: 52.0080874, lng: 4.3559556 };
const [ZO, NO, NW, ZW]: readonly Punt[] = [[0, 0], [-28.1, -93.4], [-62.2, -85.3], [-11.6, 8.7]] as const;

/** Breedte van een vak: in de BAG staat om de drie meter een stijl. */
export const VAK_M = 3;
/** Onderkant van elke rij vakken, en als laatste de bovenkant. */
export const RIJHOOGTE = [0, 4.8, 8, 11.2, 14.4, 17.6, 20.8, 24];
/** Laatste rij van de doorlopende gevel. De twee koppen stoppen een rij eerder: daar beginnen de trapgevels, met inhammen ertussen. */
export const LAATSTE_RIJ = 4;
export const laatsteRij = (gevel: Gevelnaam) => (gevel === 'noord' || gevel === 'zuid' ? LAATSTE_RIJ - 1 : LAATSTE_RIJ);
/** Op het dak ligt nog een verdieping terug. */
export const TERUG_RIJ = 5;
/** Zo ver ligt het dak op de koppen terug, en de verdieping erboven rondom: oost, noord, west en zuid. */
export const INHAM_M = [0, 5, 0, 5] as const;
export const TERUG_M = [7, 9, 7, 9] as const;

interface Gevel {
  naam: Gevelnaam;
  a: Punt;
  b: Punt;
  vakken: number;
}

/** Rondom, met de buitenkant aan de linkerhand. Oost is het plein, noord het water en de brug, west de Coenderstraat. */
export const GEVELS: readonly Gevel[] = [
  { naam: 'oost', a: ZO!, b: NO!, vakken: 32 },
  { naam: 'noord', a: NO!, b: NW!, vakken: 12 },
  { naam: 'west', a: NW!, b: ZW!, vakken: 36 },
  { naam: 'zuid', a: ZW!, b: ZO!, vakken: 5 },
];
export const OMTREK: readonly Punt[] = GEVELS.map(({ a }) => a);

/** Schuift elke zijde van de omtrek zijn eigen aantal meters naar binnen. */
export function krimp(omtrek: readonly Punt[], perZijde: readonly number[]): Punt[] {
  const zijden = omtrek.map((a, i) => {
    const b = omtrek[(i + 1) % omtrek.length]!;
    const meters = perZijde[i]!;
    const ver = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dz] = [(b[0] - a[0]) / ver, (b[1] - a[1]) / ver];
    return { plek: [a[0] + dz * meters, a[1] - dx * meters], dx, dz } as const;
  });
  return zijden.map((zijde, i): Punt => {
    const vorige = zijden.at(i - 1)!;
    const [wx, wz] = [zijde.plek[0] - vorige.plek[0], zijde.plek[1] - vorige.plek[1]];
    const ver = (wx * zijde.dz - wz * zijde.dx) / (vorige.dx * zijde.dz - vorige.dz * zijde.dx);
    return [vorige.plek[0] + vorige.dx * ver, vorige.plek[1] + vorige.dz * ver];
  });
}

export interface Opening {
  gevel: Gevelnaam;
  /** Bovenrand van links naar rechts: kolom langs de gevel en hoogte in meters. */
  profiel: readonly (readonly [kolom: number, y: number])[];
}

/** Zes vakken breed staat er in de BAG geen stijl. De bovenrand tekent een oude gevel na; die vorm is geschat van een foto. */
const opening = (eerste: number, ...rand: readonly (readonly [number, number])[]): Opening =>
  ({ gevel: 'oost', profiel: rand.map(([kolom, y]) => [eerste + kolom, y] as const) });
/** Grote glazen openingen aan het plein, elk met een andere bovenrand: recht, schuin, een puntdak en kleine treden. */
export const OPENINGEN: readonly Opening[] = [
  opening(3, [0, 8.2], [1.2, 8.2], [2.4, 10.4], [3.5, 13], [4.6, 10.4], [5.2, 10.4], [5.2, 9.3], [6, 9.3]),
  opening(13, [0, 9.2], [0.7, 9.2], [0.7, 10.3], [1.4, 10.3], [1.4, 11.4], [2.5, 13.4], [3.6, 11.4], [4.8, 9.2], [6, 9.2]),
  opening(23, [0, 8.2], [0.6, 8.2], [0.6, 9.3], [1.2, 9.3], [1.2, 10.4], [1.8, 10.4], [2.9, 13], [4, 10.4], [5, 8.4], [6, 8.4]),
];

/** Aan de kop bij het water steken de regels van deze rijen als balkonranden voorbij de hoek. */
export const UITSTEKEND = { gevel: 'noord', rijen: [1, 2, 3], meters: 0.9 } as const;

/** Richting langs de gevel aan het plein. Daar evenwijdig aan ligt het veld zonnepanelen, geschat van de luchtfoto. */
export const LANGS: readonly [number, number] = [-0.2881, -0.9576];
export const ZONVELD = { langs: [16, 84], dwars: [-13, -4] } as const;
