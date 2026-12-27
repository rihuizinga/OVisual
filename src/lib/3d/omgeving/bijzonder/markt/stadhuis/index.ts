import { bouwBalustrade, bouwBeelden, bouwSchoorstenen, WACHTERS } from './balustrade';
import { bouwDak } from './dak';
import { bouwOrde, bouwVoorgevel, bouwVoorramen, bouwZijgevel } from './gevel';
import { bouwIngang } from './ingang';
import { bouwJustitia, bouwMiddentop } from './topstuk';
import { bouwToren } from './toren';
import type { Stap } from '../vorm/stap';

export { KIJKT_NAAR, PLEK } from './maten';

/** Het stadhuis in stukjes, zodat er tussendoor beelden getekend kunnen worden. */
export const STAPPEN: readonly Stap[] = [
  bouwVoorgevel,
  (m, fijn) => bouwVoorramen(m, 0, fijn),
  (m, fijn) => bouwVoorramen(m, 1, fijn),
  bouwOrde,
  (m, fijn) => bouwZijgevel(m, true, fijn),
  (m, fijn) => bouwZijgevel(m, false, fijn),
  bouwIngang, bouwBalustrade, bouwBeelden, bouwMiddentop, bouwDak, bouwSchoorstenen, bouwToren, bouwJustitia, ...WACHTERS,
];
