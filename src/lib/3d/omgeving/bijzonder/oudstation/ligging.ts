import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../../spoor/wereld';
import { maakStraathoogte, type Straathoogte } from '../../straat/hoogte/straathoogte';
import { HOEK } from './maten';

/** Hoe hoog het tuinpad en de straat eromheen liggen, in meters boven het plein voor de ingang van NS. */
export interface Tuinligging {
  hoog: number;
  straat: Straathoogte;
}

/** Het tuinpad ligt op 2,46 meter boven NAP, het plein op 2,0 (AHN). */
export const BOVEN_PLEIN_M = 0.46;
/** Zolang de straat overal vlak is: een tussenmaat, want in het echt is het aan de westkant 2,2 meter en aan de oostkant niets. */
export const BOVEN_VLAK_M = 1.1;

export const opVlakkeStraat = (hoog = BOVEN_VLAK_M): Tuinligging => ({ hoog, straat: () => 0 });

/** Een plek op straat vlak voor de noordelijke trap, in meters vanaf de noordwesthoek van het gebouw. */
const VOOR_DE_TRAP = [-26, 38] as const;

/** De tuin bij deze straat: is die vlak, dan geldt de tussenmaat, en anders de gemeten hoogte. */
export function tuinligging(midden: Coordinaat, straat: Straathoogte = maakStraathoogte(midden)): Tuinligging {
  const [x, z] = maakProjectie(midden)([HOEK.lat, HOEK.lng]);
  const vlak = straat(x + VOOR_DE_TRAP[0], z + VOOR_DE_TRAP[1]) === 0;
  return vlak ? opVlakkeStraat() : { hoog: BOVEN_PLEIN_M, straat };
}
