import type { Plaats } from '../wereld/typen';

/** 0 is alles, 1 is genoeg, 2 is een eenvoudige vorm; 3 is nog nergens neergezet. */
export type Detail = 0 | 1 | 2 | 3;

const DICHTBIJ = 18;
const MIDDEN = 60;
/** Pas wisselen als iemand echt over de grens is, anders flikkert het. */
const SPELING = 1.5;
/** In een volle hal krijgen alleen de dichtstbijzijnde mensen alle details; dat houdt het onder 600.000 driehoeken. */
const HOOGSTENS_FIJN = 14;

/** Kiest per persoon hoeveel detail nodig is. Geeft terug of er iets veranderde. */
export function maakDetailkeuze() {
  let fijnTot = DICHTBIJ;
  return (mensen: readonly (Plaats & { detail: Detail })[], ik: Plaats): boolean => {
    let fijn = 0;
    let anders = false;
    for (let i = 0; i < mensen.length; i++) {
      const p = mensen[i]!;
      const ver = Math.hypot(p.x - ik.x, p.y - ik.y, p.z - ik.z);
      const was = p.detail;
      if (ver < fijnTot + (was === 0 ? SPELING : 0)) p.detail = 0;
      else p.detail = ver < MIDDEN + (was <= 1 ? SPELING : 0) ? 1 : 2;
      if (p.detail === 0) fijn++;
      if (p.detail !== was) anders = true;
    }
    if (fijn > HOOGSTENS_FIJN) fijnTot *= 0.96;
    else if (fijn < HOOGSTENS_FIJN - 3) fijnTot = Math.min(DICHTBIJ, fijnTot * 1.01);
    return anders;
  };
}
