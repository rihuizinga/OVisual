import type { Plaats } from '../../wereld/typen';
import type { Stallingplek } from '../stalling/bouwStalling';
import { voorPlek } from '../stalling/opstelling';
import type { GeplaatsteStalling } from '../stalling/plaatsStalling';

const BEREIK_M = 1.9;
/** Een bovenrek trek je pas omlaag als je er recht voor staat. */
const BOVEN_M = 0.9;

/** Het dichtstbijzijnde vrije rek onder en boven, als je er met je fiets voor staat. */
export function rekkenBij(geplaatst: GeplaatsteStalling | null, ik: Plaats): Stallingplek[] {
  if (!geplaatst) return [];
  const { stalling, naarBinnen } = geplaatst;
  const hier = naarBinnen(ik);
  const ver = (plek: Stallingplek) => {
    const { x, z } = voorPlek(plek, 1.6);
    return Math.hypot(x - hier.x, z - hier.z);
  };
  return [false, true].flatMap((boven) => stalling.plekken
    .filter((plek) => plek.vrij && plek.boven === boven)
    .map((plek) => ({ plek, m: ver(plek) }))
    .filter(({ m }) => m < (boven ? BOVEN_M : BEREIK_M))
    .sort((a, b) => a.m - b.m)
    .slice(0, 1)
    .map(({ plek }) => plek));
}
