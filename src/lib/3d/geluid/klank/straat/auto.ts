import { band, hoogdoor, laagdoor, maakGolf, maakToeval, opPiek, sinus, witteRuis, zacht, type Golf } from '../dsp';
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

/** Botsing: een doffe dreun, plaatwerk dat kreukelt, en glas dat nog even natikt. */
export function autoklap(rate: number, zaad: number): Golf {
  const toeval = maakToeval(910 + zaad);
  const ruis = witteRuis(toeval);
  const [dreun, plaat, glas] = [laagdoor(160, rate), band(620, rate, 1.4), hoogdoor(4200, rate)];
  const tikken = Array.from({ length: 14 }, () => 0.06 + toeval() ** 1.6 * 0.8);
  return opPiek(maakGolf(1.1, rate, (t) => {
    const wit = ruis();
    const scherven = tikken.reduce((som, op) => som + (t > op ? slag(t - op, 0.012) : 0), 0);
    return dreun(wit) * slag(t, 0.11) * 5 + sinus(62, t) * slag(t, 0.09) * 0.8
      + plaat(wit) * (slag(t, 0.07) + 0.5 * slag(t - 0.06, 0.1)) * 1.6 + glas(wit) * (slag(t, 0.05) + scherven) * 0.35;
  }), rate, 0.6);
}

/** Je raakt iemand: een zachte bons, meer schrik dan pijn. */
export function bons(rate: number, zaad: number): Golf {
  const ruis = witteRuis(maakToeval(940 + zaad));
  const dof = laagdoor(240, rate);
  return opPiek(maakGolf(0.3, rate, (t) => dof(ruis()) * slag(t, 0.05) * 3 + sinus(84, t) * slag(t, 0.06) * 0.5), rate, 0.35);
}

/** Een auto in het water: een brede plons, spetters die terugvallen, en bellen. */
export function plons(rate: number, zaad: number): Golf {
  const toeval = maakToeval(970 + zaad);
  const ruis = witteRuis(toeval);
  const [breed, laag, spet] = [band(520, rate, 0.6), laagdoor(130, rate), hoogdoor(2600, rate)];
  const bellen = Array.from({ length: 12 }, () => ({ op: 0.9 + toeval() * 1.5, hz: 190 + toeval() * 260 }));
  return opPiek(maakGolf(2.7, rate, (t) => {
    const wit = ruis();
    const bel = bellen.reduce((som, { op, hz }) => som + (t > op ? sinus(hz * (1 + (t - op) * 2.2), t - op) * slag(t - op, 0.05) : 0), 0);
    return laag(wit) * slag(t, 0.13) * 5 + breed(wit) * slag(t, 0.3) * 1.8
      + spet(wit) * slag(Math.max(0, t - 0.15), 0.45) * 0.4 + bel * 0.16;
  }), rate, 0.55);
}
