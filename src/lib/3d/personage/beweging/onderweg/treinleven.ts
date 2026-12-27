import type { Gebaar } from '../../../wereld/typen';
import type { Personagehouding } from '../hand/drager';
import type { Tijdverdrijf } from './tijdverdrijf';

/** Wat iemand op een stoel in de trein doet als die alleen reist. Praten met de buur gaat met `praten` en `luisteren`. */
export type Zitleven = 'telefoon' | 'raam' | 'lezen' | 'dommelen' | 'koffie' | 'rust';
/** Wat iemand doet die een paal vasthoudt. */
export type Staleven = 'telefoon' | 'raam' | 'rust';

type Kansen<T extends string> = Readonly<Record<T, number>>;
/** Hoe vaak iets voorkomt; samen 1. Een schatting. */
export const ZITKANSEN: Kansen<Zitleven> = { telefoon: 0.36, raam: 0.2, lezen: 0.12, dommelen: 0.1, koffie: 0.08, rust: 0.14 };
/** Vroeg in de ochtend en laat op de avond wordt er vaker gedommeld. */
export const SLAPERIG: Kansen<Zitleven> = { telefoon: 0.28, raam: 0.14, lezen: 0.08, dommelen: 0.3, koffie: 0.08, rust: 0.12 };
export const STAKANSEN: Kansen<Staleven> = { telefoon: 0.5, raam: 0.25, rust: 0.25 };

/** Kiest met een getal van 0 tot 1. */
export function kiesLeven<T extends string>(kansen: Kansen<T>, lot: number): T {
  const namen = Object.keys(kansen) as T[];
  let over = lot;
  for (const naam of namen) if ((over -= kansen[naam]) < 0) return naam;
  return namen.at(-1)!;
}

const DOET: Record<'lezen' | 'dommelen' | 'raam', Record<-1 | 1, Tijdverdrijf>> = {
  lezen: { [-1]: { wat: 'lezen', raam: -1 }, 1: { wat: 'lezen', raam: 1 } },
  dommelen: { [-1]: { wat: 'dommelen', raam: -1 }, 1: { wat: 'dommelen', raam: 1 } },
  raam: { [-1]: { wat: 'raam', raam: -1 }, 1: { wat: 'raam', raam: 1 } },
};
const GEBAAR: Partial<Record<Zitleven, Gebaar>> = { telefoon: 'telefoon', koffie: 'koffie' };

/** Zo lang duurt een beurt, en zo vaak kijkt iemand dan even op van wat hij doet. */
const [BEURT_S, KIJKT_OP] = [9, 0.22];
const lot = (beurt: number, eigen: number) => {
  const getal = Math.sin(beurt * 127.1 + eigen * 311.7) * 43_758.5453;
  return getal - Math.floor(getal);
};

/** Is het nu een beurt om op te kijken? Wie slaapt, doet dat niet. */
const kijktOp = (tijd: number, eigen: number) => lot(Math.floor(tijd / BEURT_S + eigen), eigen) < KIJKT_OP;

/**
 * Schrijft in `houding` wat iemand op een stoel nu doet: `gebaar`, `doet` en `blik`. Af en toe kijkt iemand vanzelf op.
 * `raam` is de kant van het raam: links (-1) of rechts (1).
 */
export function zetZitleven(houding: Personagehouding, leven: Zitleven, tijd: number, eigen: number, raam: -1 | 1): void {
  const op = kijktOp(tijd, eigen);
  houding.blik = 0;
  houding.gebaar = 'zitten';
  houding.doet = undefined;
  if (leven === 'dommelen') houding.doet = DOET.dommelen[raam];
  else if (leven === 'raam') houding.doet = op ? undefined : DOET.raam[raam];
  else if (op) houding.doet = leven === 'rust' ? DOET.raam[raam] : undefined;
  else if (leven === 'lezen') houding.doet = DOET.lezen[raam];
  else houding.gebaar = GEBAAR[leven] ?? 'zitten';
}

/** Hetzelfde voor wie bij een paal staat; geef zelf `paal` en `rit` mee. `raam` is waar het raam zit, in radialen naar rechts. */
export function zetStaleven(houding: Personagehouding, leven: Staleven, tijd: number, eigen: number, raam = 0.7): void {
  const op = kijktOp(tijd, eigen);
  houding.gebaar = leven === 'telefoon' && !op ? 'telefoon' : 'staan';
  houding.blik = (leven === 'raam') !== op ? raam : 0;
}
