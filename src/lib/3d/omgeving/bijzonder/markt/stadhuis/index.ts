import type { Metselaar } from '../vorm/metselaar';
import { bouwBalustrade, bouwBeelden, bouwSchoorstenen } from './balustrade';
import { bouwDak } from './dak';
import { bouwOrde, bouwVoorgevel, bouwVoorramen, bouwZijgevel } from './gevel';
import { bouwIngang } from './ingang';
import { bouwMiddentop } from './topstuk';
import { bouwToren } from './toren';

export { KIJKT_NAAR, PLEK } from './maten';

/** Het stadhuis in stukjes, zodat er tussendoor beelden getekend kunnen worden. */
export const STAPPEN: readonly ((m: Metselaar, fijn: boolean) => void)[] = [
  bouwVoorgevel,
  (m, fijn) => bouwVoorramen(m, 0, fijn),
  (m, fijn) => bouwVoorramen(m, 1, fijn),
  bouwOrde,
  (m, fijn) => bouwZijgevel(m, true, fijn),
  (m, fijn) => bouwZijgevel(m, false, fijn),
  bouwIngang, bouwBalustrade, bouwBeelden, bouwMiddentop, bouwDak, bouwSchoorstenen, bouwToren,
];
