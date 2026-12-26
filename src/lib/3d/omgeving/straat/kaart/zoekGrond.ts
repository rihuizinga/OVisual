import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Gronddeel } from '../typen';

const VAK_M = 20;

/** Ligt een plek binnen de buitenrand en buiten de gaten? */
export const ligtOp = (plek: Punt, ringen: readonly (readonly Punt[])[]) => ringen.filter((ring) => ligtIn(plek, ring)).length % 2 === 1;

/** Verdeelt de grond in vakken, zodat elke vraag maar een paar stukken hoeft te bekijken. */
export function maakZoeker(delen: readonly Gronddeel[]): (plek: Punt) => Gronddeel | null {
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
  return (plek) => {
    const hier = (vakken.get(`${vak(plek[0])}_${vak(plek[1])}`) ?? []).filter(({ ringen }) => ligtOp(plek, ringen));
    return hier.find(({ brug }) => brug) ?? hier[0] ?? null;
  };
}
