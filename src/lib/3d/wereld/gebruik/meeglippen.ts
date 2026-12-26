import { poortmaat, voorbij } from '../../navigatie/vloeren/poort';
import type { Plaats, Vloer } from '../typen';

/** Zo dicht achter iemand kom je er nog mee door. */
const VLAK_ACHTER_M = 1.9;
/** De ander loopt echt voor je, en is het poortje al in. */
const [VOOR_JE_M, LOOPT_MS] = [0.25, 0.15];

/** Wie er door een poortje gaat; we lezen steeds waar die nu is. */
interface Voorganger {
  plek: Plaats;
  vx: number;
  vz: number;
}

/** Vlak achter een ander aan door een open poortje, zonder in te checken. */
export function maakMeeglippen(bijErdoor: (vloer: Vloer) => void) {
  const voorgangers = new Map<Vloer, Voorganger>();
  let glipt: { vloer: Vloer; kant: number } | null = null;
  return {
    gaatErdoor: (vloer: Vloer, wie: Voorganger) => void voorgangers.set(vloer, wie),
    /** Loop je hier vlak achter iemand die net door dit poortje gaat? Dan glip je mee. */
    mag(vloer: Vloer, van: Plaats): boolean {
      const [maat, voor] = [poortmaat(vloer), voorgangers.get(vloer)];
      const hier = voorbij(maat, van);
      const kant = hier < 0 ? 1 : -1;
      if (!voor || !vloer.open?.() || (kant < 0 && !vloer.poort?.beide)) return false;
      const daar = voorbij(maat, voor.plek) * kant;
      const mee = (voor.vx * maat.rx + voor.vz * maat.rz) * kant > LOOPT_MS;
      const ver = Math.hypot(voor.plek.x - van.x, voor.plek.z - van.z);
      if (!mee || daar < -maat.diep || daar - hier * kant < VOOR_JE_M || ver > VLAK_ACHTER_M) return false;
      glipt = { vloer, kant };
      return true;
    },
    /** `staatOp` zegt of je nu op dat poortje staat. Voorbij het midden ben je erdoor. */
    ververs(ik: Plaats, staatOp: (vloer: Vloer) => boolean) {
      if (!glipt) return;
      const { vloer, kant } = glipt;
      if (voorbij(poortmaat(vloer), ik) * kant > 0) {
        glipt = null;
        bijErdoor(vloer);
      } else if (!staatOp(vloer)) glipt = null;
    },
  };
}
