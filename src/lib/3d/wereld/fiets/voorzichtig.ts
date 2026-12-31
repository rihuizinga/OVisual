import { remweg } from '../../fiets/rijden/krachten';
import type { Drukte } from '../../navigatie';
import type { Stuur } from '../bediening';
import type { Stand } from '../typen';

/** Zo breed kijk je vooruit, en zover van het midden van je fiets blijft iemand anders. */
const [OPZIJ_M, TUSSEN_M] = [0.7, 1.15];
const ZICHT_M = 9;
/** Rustig afremmen kost meer weg dan vol remmen, en er blijft een beetje over. */
const [RUSTIG, OVER_M] = [1.33, 0.4];
const STIL_MS = 0.3;
/** Gaat iemand zo lang niet opzij, dan mag je er stapvoets langs: niemand mag vast komen te staan. */
const [PARDON_S, STAPVOETS] = [1.6, 0.3];

/** Hoeveel meter je nog kunt voor je tegen iemand aan komt. */
export function ruimteVoor(ik: Stand, drukte: Drukte, zicht = ZICHT_M): number {
  const [vx, vz] = [Math.sin(ik.hoek), -Math.cos(ik.hoek)];
  let ruimte = Infinity;
  drukte.rond(ik, zicht, ({ plek }) => {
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
    const nodig = remweg(snelheid) * RUSTIG + OVER_M;
    // Hoe harder je gaat, hoe verder je vooruit moet kijken.
    if (ruimteVoor(ik, drukte, Math.max(ZICHT_M, nodig + TUSSEN_M + 1)) > nodig) {
      gewacht = 0;
      return stuur;
    }
    if (snelheid > STIL_MS && gewacht < PARDON_S) return { ...stuur, vooruit: -1 };
    gewacht += sec;
    return { ...stuur, vooruit: gewacht < PARDON_S ? 0 : Math.min(stuur.vooruit, STAPVOETS), rennen: false, hard: false };
  };
}
