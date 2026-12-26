import { maakGolf, opPiek, sinus, zacht, type Golf } from '../dsp';
import { slag } from '../winkel';

const bel = (hz: number, u: number, uit: number) =>
  (u < 0 ? 0 : (sinus(hz, u) + 0.3 * sinus(hz * 2, u) * Math.exp(-u / 0.09) + 0.12 * sinus(hz * 3.01, u) * Math.exp(-u / 0.04))
    * slag(u, uit));

/** Zachte gong voor de volgende halte. Eigen tonen: geen vervoerder klinkt zo. */
export function haltegong(rate: number): Golf {
  return opPiek(maakGolf(1.5, rate, (t) => (bel(587.33, t, 0.4) + bel(880, t - 0.2, 0.45)) * zacht(1.5, 1.2, t)), rate, 0.36);
}

/** Stopknop: de knop klikt en voor in de bus gaat een belletje. */
export function stopknop(rate: number): Golf {
  return opPiek(maakGolf(0.8, rate, (t) =>
    (bel(1396.91, t - 0.05, 0.16) + sinus(420, t) * slag(t, 0.008) * 0.8) * zacht(0.8, 0.6, t)), rate, 0.34);
}
