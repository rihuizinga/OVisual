import type { Plattegrond } from '@/services/ov/types';
import { meetSporen } from '@/lib/3d/station/delft/plan';

interface Stand {
  van: readonly number[];
  naar: readonly number[];
  hoek?: number;
}

/** Camerastanden voor de proefbank, in het stelsel van Delft: dwars, hoogte, langs. */
const DELFT: Record<string, [readonly [number, number, number], readonly [number, number, number], number?]> = {
  straat: [
    [34, 1.7, 38],
    [8, 6, 4],
  ],
  oost: [
    [44, 1.7, -6],
    [20, 4, -4],
  ],
  gevel: [
    [70, 14, 60],
    [0, 8, -10],
  ],
  boven: [
    [60, 70, 70],
    [-6, 0, -20],
  ],
  mat: [
    [26.6, 1.7, 5.6],
    [22.9, 0.3, 4],
  ],
  matbinnen: [
    [18.6, 1.7, 6],
    [23.4, 0.2, 4],
  ],
  halbord: [
    [15.4, 1.7, -20.6],
    [16.9, 3, -15.7],
  ],
  perronbord: [
    [7.2, -7.3, 28.6],
    [7.8, -5.9, 33],
  ],
  hal: [
    [17.5, 1.7, 11],
    [-3, 2.4, -22],
  ],
  halnoord: [
    [-2, 1.7, -37],
    [1, 2.6, -5],
  ],
  poortjes: [
    [2, 1.7, -31],
    [-1, 1.1, -14],
  ],
  winkels: [
    [-13.6, 1.7, -14],
    [-22, 1.9, 6],
  ],
  winkelah: [
    [-11.5, 1.7, -27],
    [-22, 1.7, -34],
  ],
  winkelnoord: [
    [-3, 1.7, -29],
    [-7, 1.9, -42],
  ],
  kiosk: [
    [-14.6, 1.7, -15],
    [-24, 1.5, -18.5],
  ],
  gewelf: [[2, 1.7, -19], [-3, 7, 6], 75],
  vide: [
    [14.5, 1.7, -1],
    [-6, -3, -3],
  ],
  roltrap: [
    [0, 1.75, -14.3],
    [0, -3.4, 2],
  ],
  tussen: [
    [-2.4, -2.5, 12],
    [4, -3, -8],
  ],
  tussenzuid: [
    [2, -2.5, -1.4],
    [-1, -2.9, 14],
  ],
  naarperron: [
    [11.3, -2.45, 11.2],
    [11.2, -8.4, 27],
  ],
  perronzuid: [
    [6.6, -7.3, 32],
    [10.6, -7.6, 90],
  ],
  perronnoord: [
    [13.4, -7.3, 62],
    [10, -7.4, -10],
  ],
  perronwest: [
    [-13.2, -7.3, 40],
    [-10.5, -7.5, -20],
  ],
  onderhal: [
    [6.2, -7.3, 26],
    [11, -6.4, -6],
  ],
  bank: [
    [8, -7.3, 40.5],
    [10.6, -8.2, 45],
  ],
  lift: [
    [7.6, -2.5, 1],
    [11, -3.2, 5],
  ],
};

/** `eigen` is een stand in stationsmaten: dwars, hoogte en langs het spoor, eerst waar je staat en dan waar je naar kijkt. */
export function standenVoor(kaart: Plattegrond, eigen?: string | null): Record<string, Stand> {
  const plan = meetSporen(kaart);
  if (plan) {
    const naar = ([v, y, u]: readonly [number, number, number]) => {
      const [x, z] = plan.stelsel.naarWereld(v, u);
      return [x, y, z];
    };
    const [v = 0, y = 0, u = 0, w = 0, h = 0, s = 0] = eigen?.split(',').map(Number) ?? [];
    const standen: typeof DELFT = { ...DELFT, ...(eigen && { eigen: [[v, y, u], [w, h, s]] as const }) };
    return Object.fromEntries(
      Object.entries(standen).map(([naam, [van, op, hoek]]) => [naam, { van: naar(van), naar: naar(op), ...(hoek && { hoek }) }]),
    );
  }
  return {};
}
