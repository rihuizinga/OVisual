import type { Metselaar } from '../vorm/metselaar';
import { bouwDak } from './dak';
import { bouwIngang, bouwVoorgevel, bouwZijgevel } from './gevel';
import { bouwBalustrade, bouwMiddentop, bouwSchoorstenen } from './topstuk';
import { bouwToren } from './toren';

export { KIJKT_NAAR, PLEK } from './maten';

/** Het stadhuis in stukjes, zodat er tussendoor beelden getekend kunnen worden. */
export const STAPPEN: readonly ((m: Metselaar, fijn: boolean) => void)[] = [
  bouwVoorgevel,
  (m, fijn) => bouwZijgevel(m, true, fijn),
  (m, fijn) => bouwZijgevel(m, false, fijn),
  bouwIngang, bouwBalustrade, bouwMiddentop, bouwDak, bouwSchoorstenen, bouwToren,
];
