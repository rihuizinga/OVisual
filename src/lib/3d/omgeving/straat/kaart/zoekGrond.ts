import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Gronddeel } from '../typen';

const VAK_M = 20;

/** Ligt een plek binnen de buitenrand en buiten de gaten? */
export const ligtOp = (plek: Punt, ringen: readonly (readonly Punt[])[]) => ringen.filter((ring) => ligtIn(plek, ring)).length % 2 === 1;

export interface Zoeker {
  (plek: Punt): Gronddeel | null;
  /** Al het water dat misschien binnen zoveel meter ligt. */
  waterBij: (plek: Punt, tot: number) => Gronddeel[];
}

/** Verdeelt de grond in vakken, zodat elke vraag maar een paar stukken hoeft te bekijken. */
export function maakZoeker(delen: readonly Gronddeel[]): Zoeker {
  const vakken = new Map<string, Gronddeel[]>();
  const vak = (waarde: number) => Math.floor(waarde / VAK_M);
  for (const deel of delen) {
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, z] of deel.ringen[0]!) [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)];
    for (let i = vak(x0); i <= vak(x1); i++) {
      for (let j = vak(z0); j <= vak(z1); j++) {
        const lijst = vakken.get(`${i}_${j}`);
        if (lijst) lijst.push(deel);
        else vakken.set(`${i}_${j}`, [deel]);
      }
    }
  }
  const zoek = (plek: Punt) => {
    const hier = (vakken.get(`${vak(plek[0])}_${vak(plek[1])}`) ?? []).filter(({ ringen }) => ligtOp(plek, ringen));
    return hier.find(({ brug }) => brug) ?? hier[0] ?? null;
  };
  return Object.assign(zoek, {
    waterBij([x, z]: Punt, tot: number) {
      const water = new Set<Gronddeel>();
      for (let i = vak(x - tot); i <= vak(x + tot); i++) {
        for (let j = vak(z - tot); j <= vak(z + tot); j++) {
          for (const deel of vakken.get(`${i}_${j}`) ?? []) if (deel.peil === 'water') water.add(deel);
        }
      }
      return [...water];
    },
  });
}
