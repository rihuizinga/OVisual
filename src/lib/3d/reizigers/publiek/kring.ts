import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats, Stand } from '../../wereld/typen';
import { ver } from '../plek/meten';

/**
 * Plekken rond iemand die speelt, in meters naar rechts en naar achteren. Links achter staat eerst: dat stuk past op een
 * telefoon in beeld als wie speelt omkijkt naar zijn publiek.
 */
const PLEKKEN = [
  [-1.8, 2], [-2.7, 1.5], [-1.9, 0.9], [-1.05, 2.65], [-2.8, 2.5], [-1.95, 3.05], [-3.7, 2.05], [0.7, 3.3], [2.9, 0.6], [3, 2.6],
] as const;
/** Verder dan dit van de bedachte plek staat er iets in de weg. */
const PAST_M = 0.1;

/** Waar je kunt staan luisteren, met je gezicht naar de muziek. `sta` is de lege plek achter wie speelt. */
export function luisterkring(plek: Plaats, sta: Stand, navigatie: Pick<RustigeNavigatie, 'stap'>): Stand[] {
  const [sin, cos] = [Math.sin(sta.hoek), Math.cos(sta.hoek)];
  return PLEKKEN.flatMap(([rechts, achter]) => {
    const wens = { x: plek.x + cos * rechts - sin * achter, y: sta.y, z: plek.z + sin * rechts + cos * achter };
    const echt = navigatie.stap(sta, wens.x - sta.x, wens.z - sta.z);
    if (ver(echt, wens) > PAST_M || Math.abs(echt.y - sta.y) > 0.1) return [];
    return [{ ...echt, hoek: Math.atan2(plek.x - echt.x, echt.z - plek.z) }];
  });
}
