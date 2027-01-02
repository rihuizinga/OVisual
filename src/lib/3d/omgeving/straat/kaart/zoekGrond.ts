import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import { voltooi, type Werk } from '../../../navigatie/werk';
import type { Gronddeel } from '../typen';

/** Na zoveel stukken mag het volgende beeld. */
const HAP = 100;

const VAK_M = 20;

/** Ligt een plek binnen de buitenrand en buiten de gaten? */
export const ligtOp = (plek: Punt, ringen: readonly (readonly Punt[])[]) => ringen.filter((ring) => ligtIn(plek, ring)).length % 2 === 1;

export interface Zoeker {
  (plek: Punt): Gronddeel | null;
  /** Al het water dat misschien binnen zoveel meter ligt. */
  waterBij: (plek: Punt, tot: number) => Gronddeel[];
}

/** Een vaart heeft duizenden punten. Vanaf zoveel punten kijken we alleen naar de zijden op de hoogte van de vraag. */
const VEEL_PUNTEN = 24;

/** Zelfde antwoord als `ligtOp`, maar per rij vakken onthouden we welke zijden daar lopen: ax, az, bx, bz achter elkaar. */
function maakLigtOp({ ringen }: Gronddeel): (plek: Punt) => boolean {
  if (ringen.reduce((som, ring) => som + ring.length, 0) < VEEL_PUNTEN) return (plek) => ligtOp(plek, ringen);
  const rijen = new Map<number, number[]>();
  function zijdenIn(rij: number): number[] {
    const zijden: number[] = [];
    for (const ring of ringen) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [[ax, az], [bx, bz]] = [ring[i]!, ring[j]!];
        if (Math.max(az, bz) >= rij * VAK_M && Math.min(az, bz) <= (rij + 1) * VAK_M) zijden.push(ax, az, bx, bz);
      }
    }
    rijen.set(rij, zijden);
    return zijden;
  }
  return ([x, z]) => {
    const rij = Math.floor(z / VAK_M);
    const zijden = rijen.get(rij) ?? zijdenIn(rij);
    let binnen = false;
    for (let i = 0; i < zijden.length; i += 4) {
      const [ax, az, bx, bz] = [zijden[i]!, zijden[i + 1]!, zijden[i + 2]!, zijden[i + 3]!];
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) binnen = !binnen;
    }
    return binnen;
  };
}

/** Verdeelt de grond in vakken, zodat elke vraag maar een paar stukken hoeft te bekijken. */
export const maakZoeker = (delen: readonly Gronddeel[]): Zoeker => voltooi(werkZoeker(delen));

/** Hetzelfde in kleine hapjes, voor onderweg. */
export function* werkZoeker(delen: readonly Gronddeel[]): Werk<Zoeker> {
  const vakken = new Map<string, Gronddeel[]>();
  const ligt = new Map<Gronddeel, (plek: Punt) => boolean>();
  const vak = (waarde: number) => Math.floor(waarde / VAK_M);
  for (const [nummer, deel] of delen.entries()) {
    if (nummer % HAP === HAP - 1) yield;
    let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, z] of deel.ringen[0]!) [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)];
    const precies = maakLigtOp(deel);
    ligt.set(deel, (plek) => plek[0] >= x0 && plek[0] <= x1 && plek[1] >= z0 && plek[1] <= z1 && precies(plek));
    for (let i = vak(x0); i <= vak(x1); i++) {
      for (let j = vak(z0); j <= vak(z1); j++) {
        const lijst = vakken.get(`${i}_${j}`);
        if (lijst) lijst.push(deel);
        else vakken.set(`${i}_${j}`, [deel]);
      }
    }
  }
  const zoek = (plek: Punt) => {
    const hier = (vakken.get(`${vak(plek[0])}_${vak(plek[1])}`) ?? []).filter((deel) => ligt.get(deel)!(plek));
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
