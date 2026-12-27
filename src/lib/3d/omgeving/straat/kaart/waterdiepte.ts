import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie } from '../../../spoor/wereld';
import { ligtOp } from './zoekGrond';

/**
 * Water dat duidelijk dieper onder de straat ligt dan elders, gemeten met de hoogtekaart (AHN): het verschil tussen het water en
 * de kade ernaast. Elk punt wijst één stuk water op de kaart aan. Kies stukken die samen bij bruggen ophouden: daar valt het
 * verschil met het gewone peil niet op.
 */
const DIEP_WATER = [
  // De grachten rond station Delft en het Huis van Delft: kades op 1,8 tot 1,9 meter boven NAP, water op 0,4 eronder.
  {
    diepte: 2.25,
    punten: [[52.00583, 4.35871], [52.00937, 4.35502], [52.00929, 4.3556], [52.00951, 4.35549], [52.00894, 4.35526]],
  },
] as const;

/** Geeft per stuk water hoe diep het onder de straat ligt, of niets als het gewone peil geldt. */
export function maakWaterdiepte(station: Coordinaat): (ringen: readonly (readonly Punt[])[]) => number | undefined {
  const naar = maakProjectie(station);
  const plekken = DIEP_WATER.map(({ diepte, punten }) => ({ diepte, punten: punten.map(([lat, lng]) => naar([lat, lng])) }));
  return (ringen) => plekken.find(({ punten }) => punten.some((punt) => ligtOp(punt, ringen)))?.diepte;
}
