/** Wat er moet staan voordat je de wereld in mag, in de volgorde waarin je het leest. Op `weer` wachten we ook, maar dat noemen we niet. */
export const LAADSTAPPEN = ['straten', 'huizen', 'mensen', 'laatste'] as const;
export type Laadstap = (typeof LAADSTAPPEN)[number] | 'weer';

export interface Laadnieuws {
  klaar: readonly Laadstap[];
  /** Duurde te lang; dit komt er later vanzelf bij. */
  later: readonly Laadstap[];
  /** Zonder dit kun je bijna nergens lopen, en het duurt te lang. De speler kiest: opnieuw, of toch beginnen. */
  vast: boolean;
}

export interface Proef {
  /** Staat het er? Wordt elk beeld gevraagd tot het antwoord ja is. */
  af: () => boolean;
  /** Zo lang wachten we hooguit. */
  hoogstens: number;
  /** Kan het echt niet zonder? */
  nodig?: boolean;
}

/**
 * Houdt je buiten tot alles om je heen er staat, maar nooit langer dan nodig. Roep elk beeld `ververs` aan. De laatste stap begint
 * pas als de rest er is.
 */
export function maakKlaarzetter(proeven: Record<Laadstap, Proef>, bijNieuws: (nieuws: Laadnieuws) => void, nu = () => performance.now()) {
  const [klaar, later]: [Laadstap[], Laadstap[]] = [[], []];
  const wachtOp = new Set(Object.keys(proeven) as Laadstap[]);
  const begin = nu();
  let [laatsteBegin, vast, toch] = [Infinity, false, false];
  let gereed = () => {};
  const af = new Promise<void>((los) => (gereed = los));

  function bekijk(stap: Laadstap): Laadstap[] | null {
    const { af: isAf, hoogstens, nodig } = proeven[stap];
    if (isAf()) return klaar;
    const teLang = nu() - (stap === 'laatste' ? laatsteBegin : begin) > hoogstens;
    if (!teLang) return null;
    if (nodig && !toch) {
      vast = true;
      return null;
    }
    return later;
  }

  function ronde(stappen: Laadstap[]): boolean {
    let anders = false;
    for (const stap of stappen) {
      const lijst = bekijk(stap);
      if (!lijst) continue;
      lijst.push(stap);
      wachtOp.delete(stap);
      if (proeven[stap].nodig) vast = false;
      anders = true;
    }
    return anders;
  }

  return {
    af,
    /** Mag je er al in? */
    isAf: () => wachtOp.size === 0,
    ververs() {
      if (wachtOp.size === 0) return;
      const wasVast = vast;
      const rest = [...wachtOp].filter((stap) => stap !== 'laatste');
      const anders = rest.length > 0 ? ronde(rest) : ronde(['laatste']);
      if (wachtOp.size === 1 && laatsteBegin === Infinity) laatsteBegin = nu();
      if (anders || vast !== wasVast) bijNieuws({ klaar: [...klaar], later: [...later], vast });
      if (wachtOp.size === 0) gereed();
    },
    /** De speler wil niet langer wachten. */
    toch: () => void (toch = true),
  };
}
