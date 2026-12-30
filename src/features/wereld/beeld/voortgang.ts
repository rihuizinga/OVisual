import type { Haltestand } from './Laadscherm';

/** De stappen in volgorde: het deel van de ring en wat er dan gebeurt. De laatste duurt meestal het langst. */
const STAPPEN = [
  { deel: 0.1, bezig: 'De omgeving wordt gebouwd' },
  { deel: 0.25, bezig: 'De straten worden gelegd' },
  { deel: 0.25, bezig: 'De huizen worden neergezet' },
  { deel: 0.1, bezig: 'De mensen komen eraan' },
  { deel: 0.3, bezig: 'Nog even alles klaarzetten' },
] as const;
/** Zo ver loopt de ring door in de stap die nu bezig is. De rest vult pas als die stap echt klaar is. */
const ONDERWEG = 0.8;

/** Hoe vol de ring mag lopen, van 0 tot 1. Loopt nooit terug, en is pas vol als alles er staat. */
export const vulling = (standen: readonly Haltestand[]): number =>
  STAPPEN.reduce((som, { deel }, i) => som + deel * (standen[i] === 'straks' ? 0 : standen[i] === 'nu' ? ONDERWEG : 1), 0);

/** Waar de app nu mee bezig is. */
export function bezigMet(standen: readonly Haltestand[]): string {
  const nu = standen.indexOf('nu');
  return (STAPPEN[nu] ?? STAPPEN.at(-1)!).bezig;
}
