import { klem, kortsteDraai, vloeiend } from '@/lib/rekenen/getal';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';

/** Wie het alarm hoort en dichtbij is, kijkt even op. */
const [HOORT_M, KIJKT_SEC, OP_SEC, DRAAIT] = [11, 3.2, 0.35, 1.1];

/** Laat mensen in de buurt hun hoofd naar het poortje draaien, ieder net op een ander moment. */
export function maakOmkijken() {
  let [bij, sinds]: [Plaats | null, number] = [null, 0];
  return {
    begin: (plek: Plaats) => void ([bij, sinds] = [plek, 0]),
    ververs(sec: number, mensen: readonly Reiziger[]) {
      if (!bij) return;
      sinds += sec;
      const klaar = sinds > KIJKT_SEC + 1.2;
      for (const { nr, loper: { plek, hoek }, houding, zwart, aandacht } of mensen) {
        const ver = Math.hypot(plek.x - bij.x, plek.z - bij.z);
        if (zwart || aandacht || ver > HOORT_M || ver < 0.3 || Math.abs(plek.y - bij.y) > 2) continue;
        const tijd = sinds - 0.15 - (nr % 7) * 0.12;
        const mate = klaar ? 0 : vloeiend(klem(Math.min(tijd, KIJKT_SEC - tijd) / OP_SEC, 0, 1));
        houding.blik = klem(kortsteDraai(Math.atan2(bij.x - plek.x, plek.z - bij.z) - hoek), -DRAAIT, DRAAIT) * mate;
      }
      if (klaar) bij = null;
    },
  };
}
