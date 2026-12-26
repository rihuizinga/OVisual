import type { Klankstand } from './speler';

const VOORUIT_S = 0.1;
/** Zo langzaam telt als stilstaan. */
const STIL_MS = 0.15;

/**
 * Speelt iets per afgelegde meter: een las, een tegelnaad of een voetstap. Plant het op het echte moment van raken,
 * niet op het moment van tekenen. Staat iets stil, dan is het stil.
 */
export function maakOpMeters(afstand: (snelheid: number) => number, speel: (begin: number, snelheid: number) => void, eerste = 0) {
  let meter = 0;
  let volgende = eerste;
  return ({ sec, nu, sterkte: v }: Klankstand) => {
    if (!(v > STIL_MS)) return;
    meter += v * sec;
    while (meter >= volgende) {
      speel(nu + VOORUIT_S - Math.min(VOORUIT_S, (meter - volgende) / v), v);
      volgende += Math.max(0.05, afstand(v));
    }
  };
}

/** Getal van 0 tot 1 dat bij iemand hoort en nooit verandert; `nr` geeft een andere eigenschap. */
export function eigenschap(wie: string | number, nr = 0): number {
  let zaad = 2166136261 ^ (nr * 7919);
  for (const teken of String(wie)) zaad = Math.imul(zaad ^ teken.charCodeAt(0), 16777619);
  zaad = Math.imul(zaad ^ (zaad >>> 15), 0x2c1b3c6d);
  return ((zaad ^ (zaad >>> 13)) >>> 0) / 4294967296;
}
