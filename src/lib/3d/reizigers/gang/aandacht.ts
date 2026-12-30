import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import type { Plaats } from '../../wereld/typen';
import { volgVal } from '../../wereld/val';
import type { Reiziger } from '../typen';
import { draaiZittend } from '../praat/zittend';
import { draai } from './lopen';

const HOOFD_DRAAIT = 1.1;
const LUISTERT_MEE = { gebaar: 'luisteren', gezicht: 'neutraal' } as const;
const naar = (van: Plaats, tot: Plaats) => Math.atan2(tot.x - van.x, van.z - tot.z);

/** Wie omver is gereden, valt, schuift een stukje en staat weer op; wie erbij hoort, wacht. Waar zolang dat duurt. */
function valt(leden: readonly Reiziger[], sec: number): boolean {
  const gevallen = leden.filter(({ houding }) => houding.val);
  for (const { houding, loper } of gevallen) {
    const schuif = volgVal(houding.val!, sec);
    if (schuif) loper.plek = { ...loper.plek, x: loper.plek.x + schuif.dx, z: loper.plek.z + schuif.dz };
    else houding.val = undefined;
    houding.gezicht = schuif ? 'verbaasd' : undefined;
  }
  if (gevallen.length > 0) for (const lid of leden) [lid.loper.vx, lid.loper.vz, lid.gebaar] = [0, 0, lid.zit > 0 ? 'zitten' : 'staan'];
  return gevallen.length > 0;
}

/**
 * Wie wordt aangesproken, blijft staan of zitten en kijkt je aan; wie erbij hoort, luistert mee, of let zelf ergens op.
 * Waar zolang dat duurt.
 */
export function letOp(leden: readonly Reiziger[], sec: number): boolean {
  if (valt(leden, sec)) return true;
  const wie = leden.find(({ aandacht }) => aandacht);
  if (!wie?.aandacht) return false;
  for (const lid of leden) {
    lid.loper.vx = lid.loper.vz = 0;
    const { voor: doel, gebaar, gezicht } = lid.aandacht ?? { ...LUISTERT_MEE, voor: wie.houding };
    const hoek = naar(lid.loper.plek, doel);
    if (lid.zit === 0) draai(lid, hoek, sec);
    // Wie zit, blijft zitten en draait alleen hoofd en bovenlijf.
    lid.houding.blik = lid.zit > 0 ? draaiZittend(lid.houding, doel)
      : klem(kortsteDraai(hoek - lid.loper.hoek), -HOOFD_DRAAIT, HOOFD_DRAAIT);
    lid.gebaar = gebaar;
    lid.houding.gezicht = gezicht;
  }
  return true;
}

export function laatGaan(leden: readonly Reiziger[]) {
  for (const lid of leden) {
    lid.aandacht = null;
    lid.gebaarNog = 0;
    lid.gebaar = lid.zit > 0 ? 'zitten' : 'staan';
    lid.houding.gezicht = undefined;
    lid.houding.blik = 0;
  }
}
