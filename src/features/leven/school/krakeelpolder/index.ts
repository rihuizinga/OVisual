import type { Bouw } from '@/lib/3d/school/bouw';
import { buiten } from './buiten';
import { indeling } from './indeling';
import { inrichting } from './inrichting';

/**
 * De school aan de Krakeelpolderweg, waar het Repair Café in het lokaal elektrotechniek zit. De maten komen van de plattegrond: x loopt
 * langs de gevel aan de binnenplaats, weg van de Pootstraat, en z wijst van de school naar de binnenplaats. Nul is de werkplaatsdeur.
 */
export function krakeelpolder(b: Bouw) {
  for (const deel of [buiten, indeling, inrichting]) deel(b);
}
