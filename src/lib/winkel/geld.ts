import { product } from './producten';

/** Alle prijzen zijn voorbeelden en het geld is speelgeld: er bestaat nergens een echt betaalscherm. */
export const SPEELGELD = 'Speelgeld, je betaalt niets echt.';
export const SPELPRIJZEN = 'Speelgeld, en de prijzen zijn bedacht.';
/** Op kleine plastic flesjes en blikjes. */
export const STATIEGELD = 15;
export const TASPRIJS = 35;

export const euro = (centen: number) => `€ ${(centen / 100).toFixed(2).replace('.', ',')}`;

export interface Bedrag {
  spullen: number;
  statiegeld: number;
  tas: number;
  totaal: number;
}

export function rekenUit(producten: readonly string[], metTas = false): Bedrag {
  const spullen = producten.reduce((som, id) => som + product(id).prijs, 0);
  const statiegeld = producten.filter((id) => product(id).statiegeld).length * STATIEGELD;
  const tas = metTas ? TASPRIJS : 0;
  return { spullen, statiegeld, tas, totaal: spullen + statiegeld + tas };
}
