import type { Plaats, Stand } from '../../wereld/typen';
import { PERRON_HOOGTE } from '../loopvlakken';
import type { Treinwereld } from '../treinwereld';

/** Zo ver ligt een rolstoelplek hooguit van het midden van zijn deur. */
const BIJ_DEUR_M = 0.6;
/** Een groter hoogteverschil met het perron kan niet zonder plank. */
const ZONDER_PLANK_M = 0.055;

export const PLEK_ONBEKEND = 'We weten niet waar je met een rolstoel deze trein in kunt.';
export const PLANK_NODIG = 'Met een rolstoel heb je hier een plank nodig. Die is er in de app nog niet.';
export const ANDERE_DEUR = 'Hier is geen rolstoelplek. Neem een andere deur van deze trein.';

type Trein = Pick<Treinwereld, 'rolstoelplekken' | 'naarTrein'>;

/** Plekken waar je zonder plank naartoe rijdt. */
const zonderPlank = ({ rolstoelplekken, naarTrein }: Trein): Stand[] =>
  rolstoelplekken.filter((plek) => Math.abs(naarTrein(plek).hoogte - PERRON_HOOGTE) <= ZONDER_PLANK_M);

/** De rolstoelplek achter de deur op deze plek, of null als je daar niet in kunt. */
export function rolstoelplekBij(trein: Trein, deur: Plaats): Stand | null {
  const { langs } = trein.naarTrein(deur);
  return zonderPlank(trein).find((plek) => Math.abs(trein.naarTrein(plek).langs - langs) < BIJ_DEUR_M) ?? null;
}

/** Waarom je bij een deur zonder rolstoelplek niet in kunt stappen. */
export function waaromNiet(trein: Trein): string {
  if (trein.rolstoelplekken.length === 0) return PLEK_ONBEKEND;
  return zonderPlank(trein).length === 0 ? PLANK_NODIG : ANDERE_DEUR;
}
