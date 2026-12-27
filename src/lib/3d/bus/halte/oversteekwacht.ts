import type { Poorten } from '../../navigatie';
import { ligtIn } from '../../spoor/wereld';
import type { Plaats } from '../../wereld/typen';
import type { Zone } from '../vloot/oversteken';

/** Zo ver kijk je vooruit: genoeg om op de stoep te blijven staan, ook als je rent. */
const KIJK_M = 0.9;
const STAPJE_M = 0.3;

/**
 * Wie een route loopt, wacht op de stoep zolang er een bus of tram over de oversteek komt, en loopt daarna gewoon door.
 * Wie er al op staat, loopt altijd door naar de overkant.
 */
export function metOversteekwacht(
  poorten: Poorten, oversteken: readonly Zone[], { vrij, meerijden }: { vrij: (oversteek: string) => boolean; meerijden: () => boolean },
): Poorten {
  const dicht = ({ x, z }: Plaats) => oversteken.some(({ id, vlak }) => !vrij(id) && ligtIn([x, z], vlak));
  return {
    loop(navigatie, loper, sec, drukte) {
      const { plek, route, volgende, terug } = loper;
      const doel = route[terug ? volgende - 1 : volgende];
      if (doel && !meerijden() && !dicht(plek)) {
        const ver = Math.hypot(doel.x - plek.x, doel.z - plek.z) || 1;
        for (let meter = STAPJE_M; meter <= KIJK_M; meter += STAPJE_M) {
          const [x, z] = [plek.x + ((doel.x - plek.x) / ver) * meter, plek.z + ((doel.z - plek.z) / ver) * meter];
          if (!dicht({ x, y: plek.y, z })) continue;
          Object.assign(loper, { vx: 0, vz: 0, stil: 0 });
          loper.hapert.sec = 0;
          return 'onderweg';
        }
      }
      return poorten.loop(navigatie, loper, sec, drukte);
    },
  };
}
