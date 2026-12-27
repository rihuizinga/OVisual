import type { Toeval } from '@/lib/rekenen/toeval';
import type { Stand } from '../../wereld/typen';
import { stap } from './meten';

const [IN_DE_RIJ_M, LANGSTE_RIJ] = [0.95, 3];

/** Jij in de rij; zo schuiven de anderen achter je aan. */
const JIJ = -2;

/** De rijen voor de kaartautomaten en de balie: wie staat waar, en wie is er aan de beurt. */
export function maakRij(automaten: readonly Stand[], toeval: Toeval, loket?: Stand) {
  const plekken = loket ? [...automaten, loket] : automaten;
  const rijen = plekken.map((): number[] => []);
  const bijBalie = automaten.length;
  return {
    /** Nummer 0 is aan de beurt. */
    plaats(nr: number, welke: number): { nummer: number; plek: Stand } {
      const nummer = Math.max(0, rijen[welke]!.indexOf(nr));
      return { nummer, plek: stap(plekken[welke]!, -IN_DE_RIJ_M * nummer) };
    },
    /** Achteraan bij de kortste rij; null als het overal te druk is. */
    sluitAan(nr: number): number | null {
      const volgorde = automaten.map((_, i) => ({ i, lang: rijen[i]!.length + toeval() * 0.5 })).sort((a, b) => a.lang - b.lang);
      const kortste = volgorde[0]?.i;
      if (kortste === undefined || rijen[kortste]!.length >= LANGSTE_RIJ) return null;
      rijen[kortste]!.push(nr);
      return kortste;
    },
    /** Achteraan bij de balie; null als die er niet is of de rij te lang wordt. */
    sluitAanBijBalie(nr: number): number | null {
      const rij = loket && rijen[bijBalie]!;
      if (!rij || rij.length >= LANGSTE_RIJ) return null;
      rij.push(nr);
      return bijBalie;
    },
    /** Wie er vooraan staat bij de balie; null als dat niemand is, of jij. */
    vooraan: (): number | null => {
      const nr = loket && rijen[bijBalie]![0];
      return nr === undefined || nr === JIJ ? null : nr;
    },
    /** Sta jij bij de balie, dan ga je voor iedereen die nog niet geholpen wordt. */
    zetJij(staatEr: boolean, wordtGeholpen: boolean) {
      const rij = rijen[bijBalie];
      if (!rij || rij.includes(JIJ) === staatEr) return;
      if (staatEr) rij.splice(wordtGeholpen ? 1 : 0, 0, JIJ);
      else rij.splice(rij.indexOf(JIJ), 1);
    },
    verlaat(nr: number) {
      for (const rij of rijen) if (rij.includes(nr)) rij.splice(rij.indexOf(nr), 1);
    },
  };
}
