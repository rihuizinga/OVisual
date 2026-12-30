import type { Coordinaat } from '@/services/ov/types';
import { seizoen } from '@/lib/tijd/seizoen';
import { boomlampjes, maakBoomkeuze } from '../kerst/boomlicht';
import { maakLichtpunten } from '../kerst/lichtpunten';
import { BOOMZAAD, boomstand } from './bomen';
import type { Ding } from './plaats';

/** De bomen waar nu lichtjes in hangen; buiten de kersttijd geen. */
export function kiesKerstbomen(dingen: readonly Ding[], midden: Coordinaat, moment = new Date()): Ding[] {
  if (!seizoen(moment).kerst) return [];
  const inStraat = maakBoomkeuze(midden);
  return dingen.filter((ding) => ding.soort === 'boom' && inStraat(ding));
}

/** Lichtjes in deze bomen. Null als er geen zijn. */
export function maakBoomverlichting(bomen: readonly Ding[]) {
  if (bomen.length === 0) return null;
  const lampen = { value: 0 };
  return { ...maakLichtpunten(boomlampjes(BOOMZAAD), bomen.map((boom) => ({ ...boom, ...boomstand(boom) })), lampen), lampen };
}
