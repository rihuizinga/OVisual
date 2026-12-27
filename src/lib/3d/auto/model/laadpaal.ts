import { doos, stang, voegSamen, zacht, type Drie, type Vorm } from '../../station/basis/vormen';
import { MATEN } from './maten';
import { VERF } from './verf';

/** De paal staat zo ver naast de auto, vlak bij de neus. */
const [NAAST_M, VOOR_M] = [0.75, -1.35];

/** Laadpaal rechts van een elektrische auto, met de kabel erin; in dezelfde maten als de auto. */
export function vormLaadpaal(): Vorm {
  const x = MATEN.elektrisch.breed / 2 + NAAST_M;
  const [stekker, houder]: [Drie, Drie] = [[MATEN.elektrisch.breed / 2 - 0.05, 0.82, VOOR_M + 0.25], [x - 0.1, 0.95, VOOR_M]];
  // De kabel hangt door tot vlak boven de stoep.
  const kabel = Array.from({ length: 9 }, (_, i): Drie => {
    const t = i / 8;
    const op = (as: 0 | 1 | 2) => stekker[as] + (houder[as] - stekker[as]) * t;
    return [op(0), op(1) - 0.62 * 4 * t * (1 - t), op(2)];
  });
  return voegSamen([
    zacht([0.2, 1.25, 0.24], [x, 0.08, VOOR_M], VERF.paal, 0.03),
    doos([0.205, 0.1, 0.18], [x, 1.1, VOOR_M], VERF.donker),
    doos([0.21, 0.03, 0.245], [x, 1.0, VOOR_M], VERF.groen),
    ...kabel.slice(1).map((punt, i) => stang(kabel[i]!, punt, 0.014, VERF.kier, 5)),
    stang([stekker[0] - 0.04, stekker[1], stekker[2]], [stekker[0] + 0.09, stekker[1], stekker[2]], 0.035, VERF.donker, 8),
  ]);
}
export const LAADPAAL = { x: MATEN.elektrisch.breed / 2 + NAAST_M, z: VOOR_M, half: 0.13, hoog: 1.35 } as const;
