import { leestijd } from '@/lib/gesprek';

/** Wat je nu hoort: de gids aan boord, of iemand op een brug. */
export interface Vaarzin {
  wie: 'gids' | 'brug';
  tekst: string;
}

export interface Verhaal {
  langs: number;
  zinnen: readonly string[];
}

/** Even adem tussen twee zinnen. */
const ADEM_S = 0.5;

/** Vertelt één zin tegelijk, en begint een verhaal pas als de boot er is. */
export function maakVerteller() {
  let rij: string[] = [];
  let verhalen: readonly Verhaal[] = [];
  let [nu, nog]: [Vaarzin | null, number] = [null, 0];

  function zeg(wie: Vaarzin['wie'], tekst: string) {
    [nu, nog] = [{ wie, tekst }, leestijd(tekst) + ADEM_S];
  }
  return {
    nu: () => nu,
    praat: () => nu?.wie === 'gids',
    begin(zinnen: readonly string[], onderweg: readonly Verhaal[] = []) {
      [rij, verhalen, nu] = [[...zinnen], onderweg, null];
    },
    /** Iemand op de brug roept iets; niet door de gids heen. */
    roep(tekst: string): boolean {
      if (nu || rij.length) return false;
      zeg('brug', tekst);
      return true;
    },
    stil: () => void ([rij, verhalen, nu] = [[], [], null]),
    ververs(sec: number, langs: number) {
      while (verhalen[0] && langs >= verhalen[0].langs) {
        rij.push(...verhalen[0].zinnen);
        verhalen = verhalen.slice(1);
      }
      nog -= sec;
      if (nu && nog > 0) return;
      nu = null;
      const volgende = rij.shift();
      if (volgende) zeg('gids', volgende);
    },
  };
}
