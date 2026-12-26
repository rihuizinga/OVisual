import type { Toeval } from '@/lib/rekenen/toeval';
import type { Stand } from '../../wereld/typen';
import { stap } from './meten';

const [IN_DE_RIJ_M, LANGSTE_RIJ] = [0.95, 3];

/** De rijen voor de kaartautomaten: wie staat waar, en wie is er aan de beurt. */
export function maakRij(automaten: readonly Stand[], toeval: Toeval) {
  const rijen = automaten.map((): number[] => []);
  return {
    /** Nummer 0 is aan de beurt. */
    plaats(nr: number, automaat: number): { nummer: number; plek: Stand } {
      const nummer = Math.max(0, rijen[automaat]!.indexOf(nr));
      return { nummer, plek: stap(automaten[automaat]!, -IN_DE_RIJ_M * nummer) };
    },
    /** Achteraan bij de kortste rij; null als het overal te druk is. */
    sluitAan(nr: number): number | null {
      const volgorde = rijen.map((_, i) => ({ i, lang: rijen[i]!.length + toeval() * 0.5 })).sort((a, b) => a.lang - b.lang);
      const kortste = volgorde[0]?.i;
      if (kortste === undefined || rijen[kortste]!.length >= LANGSTE_RIJ) return null;
      rijen[kortste]!.push(nr);
      return kortste;
    },
    verlaat(nr: number) {
      for (const rij of rijen) if (rij.includes(nr)) rij.splice(rij.indexOf(nr), 1);
    },
  };
}
