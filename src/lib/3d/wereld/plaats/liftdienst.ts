import type { Lift } from '../../station/typen';
import type { Plaats } from '../typen';

/** Zo ver van het midden sta je nog in de cabine, opzij en vooruit: hij is vierkant, dus in een hoek ben je ook binnen. */
const CABINE_M = 1.04;
const VOOR_DEUR_M = 2.3;
const ZELFDE_HOOGTE_M = 0.4;

/** Mag je doorlopen, of sta je te wachten of mee te rijden op hoogte `y`? */
export type Liftbeurt = { mag: true } | { mag: false; y: number };

export interface Liftdienst {
  beurt: (plek: Plaats, doel?: Plaats) => Liftbeurt;
  /** Hier is de schacht, maar de lift staat er niet met open deur. */
  dicht: (plek: Plaats) => boolean;
}

const LOOP: Liftbeurt = { mag: true };

/** Laat iemand netjes op de lift wachten, meerijden met de cabine en pas uitstappen als de deur open is. */
export function maakLiftdienst(liften: readonly Lift[]): Liftdienst {
  const ver = (lift: Lift, { x, z }: Plaats) => Math.hypot(lift.x - x, lift.z - z);
  const bij = (plek: Plaats) => liften.find(({ x, z }) => Math.max(Math.abs(x - plek.x), Math.abs(z - plek.z)) < CABINE_M);
  const niveau = ({ niveaus }: Lift, y: number) => niveaus.findIndex((hoogte) => Math.abs(hoogte - y) < ZELFDE_HOOGTE_M);
  const staatOpen = (lift: Lift, y: number) => {
    const hier = niveau(lift, y);
    return hier >= 0 && lift.open(hier);
  };

  function binnen(lift: Lift, plek: Plaats, doel?: Plaats): Liftbeurt {
    if (doel) lift.roep(niveau(lift, doel.y));
    const zelfdeVerdieping = !doel || Math.abs(doel.y - plek.y) < ZELFDE_HOOGTE_M;
    if (zelfdeVerdieping && staatOpen(lift, plek.y)) return LOOP;
    const vloer = lift.hoogte();
    return { mag: false, y: Math.abs(vloer - plek.y) < ZELFDE_HOOGTE_M ? vloer : plek.y };
  }

  return {
    beurt(plek, doel) {
      const hier = bij(plek);
      if (hier) return binnen(hier, plek, doel);
      const straks = doel && bij(doel);
      if (!straks || ver(straks, plek) > VOOR_DEUR_M) return LOOP;
      straks.roep(niveau(straks, doel.y));
      return staatOpen(straks, doel.y) ? LOOP : { mag: false, y: plek.y };
    },
    dicht(plek) {
      const lift = bij(plek);
      return lift !== undefined && !staatOpen(lift, plek.y);
    },
  };
}
