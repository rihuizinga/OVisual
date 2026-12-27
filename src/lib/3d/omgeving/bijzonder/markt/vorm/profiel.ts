import type { Metselaar } from './metselaar';
import type { Plek3, Punt2, Verf } from './typen';

/**
 * Lijst met een doorsnede van `[uit, hoogte]`, van onder tegen de muur tot boven tegen de muur. Hij heeft ook een onderkant,
 * want onder een lijst loop je door. De koppen sluiten hem af.
 */
export function profiel(m: Metselaar, doorsnede: readonly Punt2[], van: number, tot: number, verf: Verf, z = 0) {
  for (let i = 1; i < doorsnede.length; i++) {
    const [[a, onder], [b, boven]] = [doorsnede[i - 1]!, doorsnede[i]!];
    m.vlak([[van, onder, z + a], [tot, onder, z + a], [tot, boven, z + b], [van, boven, z + b]], verf);
  }
  // Van opzij gezien ligt de doorsnede met de klok mee of ertegenin.
  const kop = (x: number) => doorsnede.map(([uit, y]): Plek3 => [x, y, z + uit]);
  const midden = doorsnede.findIndex(([uit]) => uit > 0);
  const vlakken = doorsnede.slice(1, -1).map((_, i) => [midden, (midden + i + 1) % doorsnede.length, (midden + i + 2) % doorsnede.length]);
  m.vlak(kop(van), verf, vlakken);
  m.vlak(kop(tot), verf, vlakken.map((hoeken) => [...hoeken].reverse()));
}

/** Zware kroonlijst: schuine onderkant, een overstekende band en een aflopende bovenkant. */
export const kroonlijst = (y: number, hoog: number, uit: number): Punt2[] => [
  [0, y], [uit * 0.22, y + hoog * 0.1], [uit * 0.22, y + hoog * 0.45], [uit * 0.55, y + hoog * 0.6], [uit, y + hoog * 0.66],
  [uit, y + hoog * 0.88], [0, y + hoog],
];
