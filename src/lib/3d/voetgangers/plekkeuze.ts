import type { Toeval } from '@/lib/rekenen/toeval';
import type { Plaats } from '../wereld/typen';
import type { Stoepkaart } from './stoepkaart';
import { vakje } from './wandelroute';

/** Zo ver om je heen komen en gaan voetgangers. */
export const KRING_M = 92;
const [DICHTST_M, POGINGEN] = [18, 14];
/** Een wandeling is minstens zo lang; korter lijkt het heen en weer lopen. */
const KORTST_M = 35;
/** Zo vaak loopt iemand een plek in die jij voor je ziet, en zo ver opzij en vooruit ligt die dan hooguit. */
const [VOOR_JE, OPZIJ, VOOR_M, DIEPTE_M] = [0.6, 0.45, 9, 55];
/** Om de meter kijken of er een muur tussen zit, op ooghoogte van wie daar staat. */
const [KIJKSTAP_M, HOOFD_M] = [1, 1.7];

type Dicht = (x: number, y: number, z: number) => boolean;

/** Staat er een gebouw tussen de camera en deze plek? */
export function zitErEenMuurTussen(dicht: Dicht, oog: Plaats, plek: Plaats): boolean {
  const [dx, dy, dz] = [plek.x - oog.x, plek.y + HOOFD_M - oog.y, plek.z - oog.z];
  const stappen = Math.ceil(Math.hypot(dx, dy, dz) / KIJKSTAP_M);
  let geraakt = 0;
  for (let n = 1; n < stappen; n++) {
    const deel = n / stappen;
    // Eén vakje is misschien een paal of een hoekje; pas een echte muur verbergt iemand helemaal.
    geraakt = dicht(oog.x + dx * deel, oog.y + dy * deel, oog.z + dz * deel) ? geraakt + 1 : 0;
    if (geraakt >= 3) return true;
  }
  return false;
}

const rond = ({ x, z }: Plaats, hoek: number, ver: number): Plaats => ({ x: x + Math.sin(hoek) * ver, y: 0, z: z - Math.cos(hoek) * ver });

/** Kiest op straat waar iemand begint en waar die heen wil. */
export function maakPlekkeuze(kaart: Stoepkaart, toeval: Toeval, kijkhoek: () => number) {
  function kies(gok: () => Plaats, past: (plek: Plaats) => boolean): Plaats | null {
    for (let n = 0; n < POGINGEN; n++) {
      const plek = gok();
      const [i, k] = vakje(plek);
      if (!kaart.isRuim(i, k)) continue;
      const hier = kaart.midden(i, k);
      if (past(hier)) return hier;
    }
    return null;
  }
  const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
  return {
    begin: (ik: Plaats, vrij: (plek: Plaats) => boolean) =>
      kies(() => rond(ik, toeval() * Math.PI * 2, DICHTST_M + Math.sqrt(toeval()) * (KRING_M - DICHTST_M)), vrij),
    /** Vaak een plek voor je uit, zodat er leven langskomt; anders ergens in de buurt. */
    doel(van: Plaats, ik: Plaats): Plaats | null {
      const voorJe = toeval() < VOOR_JE;
      const gok = voorJe
        ? () => rond(ik, kijkhoek() + (toeval() - 0.5) * 2 * OPZIJ, VOOR_M + toeval() * DIEPTE_M)
        : () => rond(van, toeval() * Math.PI * 2, KORTST_M + toeval() * 45);
      return kies(gok, (plek) => ver(plek, van) > (voorJe ? KORTST_M / 3 : KORTST_M) && ver(plek, ik) < KRING_M);
    },
  };
}

export type Plekkeuze = ReturnType<typeof maakPlekkeuze>;
