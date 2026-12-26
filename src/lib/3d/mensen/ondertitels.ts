import { AFGELUISTERD } from './gesprekken';

/** Wat er nu gezegd wordt, en of je met iemand kunt praten. */
export interface Gesprekstand {
  regel: { wie: string; tekst: string } | null;
  kanPraten: boolean;
}

const LEESTIJD_S = 3.6;
const LEESTIJD_PER_TEKEN_S = 0.035;
const STILTE_S = 9;
const VOORVAL_S = 25;

/** Eén regel tegelijk, lang genoeg om te lezen. Aangesproken worden gaat voor meeluisteren. */
export function maakOndertitels(
  meld: (stand: Gesprekstand) => void, kies: <T>(lijst: readonly T[]) => T, voorvallen: readonly string[] = [],
) {
  let totVoorval = VOORVAL_S;
  let stand: Gesprekstand = { regel: null, kanPraten: false };
  let gesprek: string[] = [];
  let rest = 0;
  let stilte = 2;

  function zet(nieuw: Partial<Gesprekstand>) {
    stand = { ...stand, ...nieuw };
    meld(stand);
  }

  function toon(wie: string, tekst: string) {
    rest = LEESTIJD_S + tekst.length * LEESTIJD_PER_TEKEN_S;
    zet({ regel: { wie, tekst } });
  }

  return {
    zeg(tekst: string) {
      gesprek = [];
      toon('Reiziger', tekst);
    },
    zetKanPraten(kanPraten: boolean) {
      if (kanPraten !== stand.kanPraten) zet({ kanPraten });
    },
    /** `praters` is waar als er twee mensen dicht bij je staan te praten. */
    ververs(sec: number, praters: () => boolean) {
      rest -= sec;
      if (rest > 0) return;
      const volgende = gesprek.shift();
      if (volgende) return toon('Vlak bij je', volgende);
      if (stand.regel) {
        stilte = STILTE_S;
        zet({ regel: null });
      }
      stilte -= sec;
      totVoorval -= sec;
      if (totVoorval <= 0 && voorvallen.length > 0) {
        totVoorval = VOORVAL_S * 2;
        return toon('Om je heen', kies(voorvallen));
      }
      if (stilte <= 0 && praters()) gesprek = [...kies(AFGELUISTERD)];
    },
  };
}
