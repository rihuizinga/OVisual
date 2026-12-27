import { inTrein } from '@/lib/3d/trein/halte/binnen';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import type { Treinen } from '@/lib/3d/trein/halte/maakTreinen';
import type { Plaats } from '../typen';
import { maakDeurgang } from './deurgang';

/** Zo ver voor en achter de trein letten we op of de camera erin zit. */
const NAAST_M = 8;

/** Waar de camera niet mag komen door een trein: de wanden om je heen, of de trein waar je naast staat. */
export function maakTreinzicht({ mijn, ruimte }: Pick<Treinen, 'mijn' | 'ruimte'>) {
  const deurgang = maakDeurgang();
  let naast: Haltetrein[] = [];
  return {
    inDeur: deurgang.open,
    /** Uit de trein waar je net uitstapt kijkt de camera je na; die telt dan niet mee. */
    dicht: (x: number, y: number, z: number): boolean =>
      ruimte.dicht(x, y, z) || naast.some(({ trein }) => trein !== deurgang.trein() && inTrein(trein, { x, y, z }) !== null),
    /** Elk beeld, met de treinen op het station en waar je bent. */
    volg(treinen: readonly Haltetrein[], ik: Plaats) {
      naast = treinen.filter(({ trein, ikBinnen }) => {
        const { langs } = trein.naarTrein(ik);
        return !ikBinnen && langs > -NAAST_M && langs < trein.lengte + NAAST_M;
      });
      deurgang.volg(mijn()?.trein ?? null, ik);
    },
  };
}
