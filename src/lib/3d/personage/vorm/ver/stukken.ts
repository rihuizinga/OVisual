import { DEEL } from '../stof';

/** Wat niet iedereen draagt, zit van een afstand in losse vormen: dan kost een hoed alleen iets als iemand hem op heeft. */
const DELEN = {
  haarKort: ['haarKort', 'knot'],
  haarBol: ['haarBol'],
  haarLang: ['haarLang'],
  hoofddoek: ['hoofddoek'],
  hoed: ['muts'],
  wijd: ['pand', 'rok'],
  uniform: ['uniform', 'das', 'dienstpet'],
  bagage: ['rugzak', 'tas', 'koffer'],
} as const;
/** En wat alleen op een meter of tien opvalt; dat hoort bij geen enkel deel van het masker. */
export type Stuk = keyof typeof DELEN | 'sjaal' | 'dwarsband' | 'koptelefoon' | 'openjas' | 'schort' | 'borstband' | 'telefoon';

/** De stukken die iemand met dit masker draagt. */
export const kiesStukken = (masker: number): Stuk[] =>
  (Object.keys(DELEN) as (keyof typeof DELEN)[]).filter((stuk) => DELEN[stuk].some((deel) => masker & (1 << DEEL[deel])));
