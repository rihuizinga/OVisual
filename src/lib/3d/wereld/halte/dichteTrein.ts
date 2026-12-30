import type { RustigeNavigatie } from '@/lib/3d/navigatie';
import { inTrein } from '@/lib/3d/trein/halte/binnen';
import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import type { Plaats } from '../typen';

/** Zolang de andere steden niet af zijn, kun je niet met de trein mee. Zet dit op null om het weer open te zetten. */
export const TREINREIS_DICHT: string | null = 'Binnenkort: met de trein naar andere steden';

type Trein = Pick<Treinwereld, 'lengte' | 'naarTrein'>;

/** De navigatie van de speler, maar een open treindeur is voor jou een muur. Reizigers stappen gewoon in en uit. */
export function zonderTrein(navigatie: RustigeNavigatie, treinen: () => readonly { trein: Trein }[]): RustigeNavigatie {
  const erin = (plek: Plaats) => treinen().some(({ trein }) => inTrein(trein, plek) !== null);
  const magNiet = (van: Plaats, naar: Plaats) => erin(naar) && !erin(van);
  return {
    ...navigatie,
    route: (van, naar, wensen) => (magNiet(van, naar) ? null : navigatie.route(van, naar, wensen)),
    vraagRoute: (van, naar, wensen) => (magNiet(van, naar) ? Promise.resolve(null) : navigatie.vraagRoute(van, naar, wensen)),
    stap(plek, dx, dz, straal) {
      // Loop je er schuin tegenaan, dan schuif je langs de trein verder.
      for (const [x, z] of [[dx, dz], [dx, 0], [0, dz]] as const) {
        const daar = navigatie.stap(plek, x, z, straal);
        if (!magNiet(plek, daar)) return daar;
      }
      return plek;
    },
  };
}
