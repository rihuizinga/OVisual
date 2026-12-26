import type { Uiterlijk } from '../personage/uiterlijk';

/** Wat je van een afstand het eerst ziet: de jas, en zonder jas de trui. */
const bovenste = ({ kleding: { jas, boven } }: Uiterlijk) => (jas.soort === 'geen' ? boven : jas);
const kruin = ({ accessoires: { hoed }, haar }: Uiterlijk) => (hoed.soort === 'geen' ? haar : hoed);

/** Hoe erg twee mensen op elkaar lijken; vooral de kleur van de jas telt. */
export function gelijkenis(a: Uiterlijk, b: Uiterlijk): number {
  const [jasA, jasB, kruinA, kruinB] = [bovenste(a), bovenste(b), kruin(a), kruin(b)];
  if (jasA.kleur !== jasB.kleur) return 0;
  const rest = Number(kruinA.soort === kruinB.soort) + Number(a.kleding.onder.kleur === b.kleding.onder.kleur);
  return (jasA.soort === jasB.soort ? 3 : 1) + rest;
}

/** Dezelfde jas, en daarbij ook dezelfde broek, hetzelfde haar of dezelfde muts. */
export const isDubbelganger = (a: Uiterlijk, b: Uiterlijk): boolean => gelijkenis(a, b) > 3;
