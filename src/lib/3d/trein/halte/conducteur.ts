import type { Houding, Plaats, Stand } from '../../wereld/typen';
import { vertrekstand } from '../../wereld/vertrek';
import type { Conducteursdeur } from '../deurplekken';

const LOOP_MS = 1.2;

/** Loopt rustig naar `doel`. */
function zetStap(van: Plaats, doel: Plaats, meters: number): Plaats {
  const ver = Math.hypot(doel.x - van.x, doel.z - van.z);
  if (ver <= meters) return doel;
  const deel = meters / ver;
  return { x: van.x + (doel.x - van.x) * deel, y: van.y + (doel.y - van.y) * deel, z: van.z + (doel.z - van.z) * deel };
}

/**
 * De conducteur van een trein die stilstaat: uitstappen, kijken, hand op, fluiten en als laatste weer naar binnen. `begin` is waar hij
 * in de trein was.
 */
export function maakConducteur(begin: Plaats | null = null) {
  let plek = begin;
  return {
    /** `nog` is het aantal seconden tot het vertrek. */
    stap(sec: number, nog: number, deur: Conducteursdeur): Houding {
      const { conducteur } = vertrekstand(nog);
      const doel: Stand = deur[conducteur.plek];
      const vorige = plek ?? deur.binnen;
      plek = zetStap(vorige, doel, LOOP_MS * sec);
      const [dx, dz] = [doel.x - plek.x, doel.z - plek.z];
      if (Math.hypot(dx, dz) < 0.01) return { ...doel, gebaar: conducteur.gebaar, snelheid: 0 };
      return { ...plek, hoek: Math.atan2(dx, -dz), gebaar: 'lopen', snelheid: LOOP_MS };
    },
  };
}
