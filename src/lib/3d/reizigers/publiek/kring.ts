import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats, Stand } from '../../wereld/typen';
import { ver } from '../plek/meten';

/**
 * Een halve kring voor iemand die speelt, in meters naar rechts en naar voren. Wie eerst komt, staat midden in beeld: dit past op
 * een telefoon, en niemand staat precies achter een ander.
 */
const PLEKKEN = [
  [-0.55, 2.3], [0.55, 2.3], [0, 3], [-0.98, 3.05], [0.98, 3.05], [-0.5, 3.8], [0.5, 3.8], [-1.75, 2.2], [1.75, 2.2], [0, 4.4],
] as const;
/** Hier, midden voor de piano, begint het zoeken: vanaf de kruk staat de kast in de weg. */
const VOOR_M = 1.5;
/** Verder dan dit van de bedachte plek staat er iets in de weg. */
const PAST_M = 0.1;

/** Waar je kunt staan luisteren, met je gezicht naar de muziek. `sta` kijkt dezelfde kant op als wie speelt. */
export function luisterkring(plek: Plaats, sta: Stand, navigatie: Pick<RustigeNavigatie, 'stap'>): Stand[] {
  const [sin, cos] = [Math.sin(sta.hoek), Math.cos(sta.hoek)];
  const op = (rechts: number, voor: number) => ({ x: plek.x + cos * rechts + sin * voor, y: sta.y, z: plek.z + sin * rechts - cos * voor });
  const begin = op(0, VOOR_M);
  return PLEKKEN.flatMap(([rechts, voor]) => {
    const wens = op(rechts, voor);
    const echt = navigatie.stap(begin, wens.x - begin.x, wens.z - begin.z);
    if (ver(echt, wens) > PAST_M || Math.abs(echt.y - sta.y) > 0.1) return [];
    return [{ ...echt, hoek: Math.atan2(plek.x - echt.x, echt.z - plek.z) }];
  });
}
