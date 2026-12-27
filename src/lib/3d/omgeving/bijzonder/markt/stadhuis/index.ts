import { bouwBalustrade, bouwBeelden, bouwSchoorstenen, WACHTERS } from './balustrade';
import { bouwDak } from './dak';
import { bouwOrde, bouwVoorgevel, bouwVoorramen, bouwZijgevel } from './gevel';
import { bouwIngang } from './ingang';
import { bouwJustitia, bouwMiddentop } from './topstuk';
import { bouwToren } from './toren';
import { blok } from '../vorm/vormen';
import { SMEEDIJZER } from '../kleuren';
import { FIETSRIJEN } from './maten';
import type { Stap } from '../vorm/stap';

export { KIJKT_NAAR, PLEK } from './maten';
export const KLEIN = { x: 0, z: 0, m: 30 };

/** De rijen fietsen geven samen één eenvoudige schaduw; de fietsen zelf zijn te dun om die te tekenen. */
const bouwFietsschaduw: Stap = (m, fijn) => {
  if (!fijn) for (const [x, van, tot] of FIETSRIJEN) blok(m, [x - 0.55, 0.3, van], [x + 0.55, 0.75, tot], SMEEDIJZER);
};

/** Het stadhuis in stukjes, zodat er tussendoor beelden getekend kunnen worden. */
export const STAPPEN: readonly Stap[] = [
  bouwVoorgevel,
  (m, fijn) => bouwVoorramen(m, 0, fijn),
  (m, fijn) => bouwVoorramen(m, 1, fijn),
  bouwOrde,
  (m, fijn) => bouwZijgevel(m, true, fijn),
  (m, fijn) => bouwZijgevel(m, false, fijn),
  bouwIngang, bouwBalustrade, bouwBeelden, bouwMiddentop, bouwDak, bouwSchoorstenen, bouwToren, bouwJustitia, ...WACHTERS, bouwFietsschaduw,
];
