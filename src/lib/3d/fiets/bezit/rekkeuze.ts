import type { Plaats } from '../../wereld/typen';
import type { Stallingplek } from '../stalling/bouwStalling';
import { voorPlek } from '../stalling/opstelling';
import type { GeplaatsteStalling } from '../stalling/plaatsStalling';

const BEREIK_M = 1.9;

export interface Rekkeuze {
  plek: Stallingplek;
  /** De goot zit nog boven; trek hem eerst naar je toe. */
  naarBeneden: boolean;
}

/** Het dichtstbijzijnde vrije rek onder en boven, als je er met je fiets voor staat. */
export function rekkenBij(geplaatst: GeplaatsteStalling | null, ik: Plaats): Rekkeuze[] {
  if (!geplaatst) return [];
  const { stalling, naarWereld } = geplaatst;
  const ver = (plek: Stallingplek) => {
    const { x, z } = naarWereld(voorPlek(plek, 1.6));
    return Math.hypot(x - ik.x, z - ik.z);
  };
  const vrij = stalling.plekken.filter((plek) => plek.vrij).map((plek) => ({ plek, m: ver(plek) })).filter(({ m }) => m < BEREIK_M);
  return [false, true].flatMap((boven): Rekkeuze[] => {
    const [beste] = vrij.filter(({ plek }) => plek.boven === boven).sort((a, b) => a.m - b.m);
    return beste ? [{ plek: beste.plek, naarBeneden: boven && stalling.gootUit(beste.plek.id) < 1 }] : [];
  });
}
