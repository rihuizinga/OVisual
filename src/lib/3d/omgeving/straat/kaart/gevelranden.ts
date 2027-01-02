import type { Punt } from '../../../spoor/spoorpad';
import { oppervlak } from '@/lib/wegen/grenzen';
import { verzamel, voltooi, type Werk } from '../../../navigatie/werk';
import type { Gronddeel } from '../typen';
import type { Zoeker } from './zoekGrond';

/** Stuk gevel dat aan de straat grenst. */
export interface Gevelrand {
  a: Punt;
  b: Punt;
  /** Eén lang, van de gevel af. */
  buiten: Punt;
}

/** Korter dan dit is een sprongetje in de muur. */
const MIN_M = 0.8;
/** Zo ver voor de gevel kijken we of daar straat ligt. */
const VOOR_M = 0.5;

/** Alle gevels waar je op straat voor kunt staan: niet tegen een ander huis, en niet aan het water. */
export const zoekGevelranden = (delen: readonly Gronddeel[], zoek: Zoeker): Gevelrand[] => voltooi(werkGevelranden(delen, zoek));

/** Hetzelfde, een paar huizen per keer. */
export function werkGevelranden(delen: readonly Gronddeel[], zoek: Zoeker): Werk<Gevelrand[]> {
  return verzamel(delen.filter(({ peil }) => peil === 'voet'), 20, ({ ringen: [ring] }) => {
    if (!ring) return [];
    const kant = oppervlak(ring) > 0 ? 1 : -1;
    return ring.flatMap((a, i): Gevelrand[] => {
      const b = ring[(i + 1) % ring.length]!;
      const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (lengte < MIN_M) return [];
      const buiten: Punt = [(kant * (b[1] - a[1])) / lengte, (-kant * (b[0] - a[0])) / lengte];
      const ervoor = zoek([(a[0] + b[0]) / 2 + buiten[0] * VOOR_M, (a[1] + b[1]) / 2 + buiten[1] * VOOR_M]);
      return ervoor && ervoor.peil !== 'voet' && ervoor.peil !== 'water' ? [{ a, b, buiten }] : [];
    });
  });
}
