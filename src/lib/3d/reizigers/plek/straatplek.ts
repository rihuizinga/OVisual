import type { Toeval } from '@/lib/rekenen/toeval';
import type { Plaats, Stand } from '../../wereld/typen';
import { BUITEN, type Gebied } from '../typen';
import { stap } from './meten';
import type { Zicht } from './zicht';

/** Zo ver van de deur komt iemand aanlopen; op een kleine kaart iets dichterbij. */
const AFSTANDEN_M = [40, 33, 27, 20, 13, 8, 5];
const POGINGEN = 4;
const VOOR_DEUR_M = 6;

/** Het midden van de stoep voor een ingang, met een willekeurige kijkrichting. */
export const voorIngang = (deur: Stand | null | undefined, toeval: Toeval): Stand | null =>
  deur ? { ...stap({ ...deur, hoek: deur.hoek + Math.PI }, VOOR_DEUR_M), hoek: toeval() * 2 * Math.PI } : null;

/** Zoekt een plek op straat bij een ingang, waar je iemand niet ziet verschijnen of verdwijnen. */
export function maakStraatplek(ingangen: readonly Stand[], gebiedVan: (plek: Plaats) => Gebied | null, toeval: Toeval) {
  return (zicht: Zicht): Stand | null => {
    if (ingangen.length === 0) return null;
    for (const afstand of AFSTANDEN_M) {
      for (let i = 0; i < POGINGEN; i++) {
        const ingang = ingangen[Math.floor(toeval() * ingangen.length)]!;
        const buiten = stap({ ...ingang, hoek: ingang.hoek + Math.PI + (toeval() - 0.5) * 2 }, afstand);
        if (gebiedVan(buiten) === BUITEN && !zicht(buiten)) return buiten;
      }
    }
    return null;
  };
}
