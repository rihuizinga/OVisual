import type { Bouwsel, Fietspunt } from './bouwsel';
import type { Fietssoort } from './soorten';
import type { Fijnheid } from './wielen';

/** Zo ver zit het midden van een pedaal naast de fiets. */
export const PEDAAL_OPZIJ_M = 0.135;

/** Crankstel rond de trapas: rechts omhoog, links omlaag. */
export function bouwCranks(b: Bouwsel, { crank }: Fietssoort, fijn: Fijnheid, as: Fietspunt = [0, 0, 0]) {
  const z = fijn === 2 ? 10 : 4;
  for (const kant of [-1, 1]) {
    b.buis([kant * 0.08, as[1], as[2]], [kant * 0.088, as[1] + kant * crank, as[2]], 0.011, 'chroom', z, 0.008);
    if (fijn === 2) b.schijf([kant * 0.084, as[1], as[2]], 0.019, 0.018, 'chroom', 14);
  }
}

/** Pedaal rond zijn eigen as; blijft vlak liggen terwijl de crank draait. */
export function bouwPedaal(b: Bouwsel, kant: -1 | 1, fijn: Fijnheid, as: Fietspunt = [0, 0, 0]) {
  const midden = as[0] + kant * PEDAAL_OPZIJ_M;
  if (fijn < 2) return b.doos([midden, as[1], as[2]], [0.085, 0.024, 0.075], 'rubber');
  b.buis([as[0] + kant * 0.085, as[1], as[2]], [midden + kant * 0.045, as[1], as[2]], 0.006, 'chroom', 8);
  for (const plek of [-0.027, 0.027]) b.doos([midden, as[1], as[2] + plek], [0.088, 0.022, 0.026], 'rubber');
  for (const plek of [-0.041, 0.041]) b.doos([midden, as[1], as[2] + plek], [0.06, 0.009, 0.003], 'licht');
}
