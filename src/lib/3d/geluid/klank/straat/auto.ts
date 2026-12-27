import { maakGolf, opPiek, sinus, zacht, type Golf } from '../dsp';
import { slag } from '../winkel';

/** Claxon: twee tonen tegelijk, kort. Een eigen klank, van geen enkel merk. */
export function claxon(rate: number): Golf {
  const toon = (hz: number, t: number) => sinus(hz, t) + 0.55 * sinus(hz * 2, t) + 0.35 * sinus(hz * 3, t) + 0.15 * sinus(hz * 5, t);
  return opPiek(maakGolf(0.55, rate, (t) => (toon(415, t) + toon(523, t)) * Math.min(1, t / 0.015) * zacht(0.55, 0.06, t)), rate, 0.4);
}

/** Richtingaanwijzer: tik, tak. */
export function knipperlicht(rate: number): Golf {
  const tik = (hz: number, u: number) => (u < 0 ? 0 : (sinus(hz, u) + 0.4 * sinus(hz * 2.7, u)) * slag(u, 0.007));
  return opPiek(maakGolf(0.45, rate, (t) => tik(1250, t) + tik(900, t - 0.35) * 0.8), rate, 0.25);
}
