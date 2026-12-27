import type { Drukte } from '../../navigatie';
import type { Stuur } from '../bediening';
import type { Stand } from '../typen';

/** Zo breed kijk je vooruit, en zover van het midden van je fiets blijft iemand anders. */
const [OPZIJ_M, TUSSEN_M] = [0.7, 1.15];
const ZICHT_M = 9;
/** Zo hard remt een fiets rustig af, met een beetje over. */
const [REMMEN_MS2, OVER_M] = [2.4, 0.4];
const STIL_MS = 0.3;
/** Gaat iemand zo lang niet opzij, dan mag je er stapvoets langs: niemand mag vast komen te staan. */
const [PARDON_S, STAPVOETS] = [1.6, 0.3];

/** Hoeveel meter je nog kunt voor je tegen iemand aan komt. */
export function ruimteVoor(ik: Stand, drukte: Drukte): number {
  const [vx, vz] = [Math.sin(ik.hoek), -Math.cos(ik.hoek)];
  let ruimte = Infinity;
  drukte.rond(ik, ZICHT_M, ({ plek }) => {
    const [dx, dz] = [plek.x - ik.x, plek.z - ik.z];
    const langs = dx * vx + dz * vz;
    if (langs > 0.2 && Math.abs(dz * vx - dx * vz) < OPZIJ_M) ruimte = Math.min(ruimte, langs - TUSSEN_M);
  });
  return ruimte;
}

/** Remt op tijd voor mensen op je weg, op de fiets en ernaast. Sturen blijf je zelf doen. */
export function maakVoorzichtig(drukte: Drukte) {
  let gewacht = 0;
  return (sec: number, ik: Stand & { snelheid: number }, stuur: Stuur): Stuur => {
    if (stuur.vooruit < 0) return stuur;
    const { snelheid } = ik;
    if (ruimteVoor(ik, drukte) > snelheid ** 2 / (2 * REMMEN_MS2) + OVER_M) {
      gewacht = 0;
      return stuur;
    }
    if (snelheid > STIL_MS && gewacht < PARDON_S) return { ...stuur, vooruit: -1 };
    gewacht += sec;
    return { ...stuur, vooruit: gewacht < PARDON_S ? 0 : Math.min(stuur.vooruit, STAPVOETS), rennen: false };
  };
}
