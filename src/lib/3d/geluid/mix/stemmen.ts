/** Zoveel geluiden tegelijk: doorlopend, kort en gesproken hebben elk hun eigen deel; samen zestien. */
export const [MAX_LUSSEN, MAX_KORT, MAX_SPREKERS] = [9, 5, 2];
/** Wat al klinkt, mag iets zachter zijn dan een nieuwkomer. Zo wisselen geluiden niet heen en weer. */
const VOORSPRONG = 1.3;
const HOORBAAR = 0.004;

export interface Kandidaat<T> {
  bron: T;
  /** Hoe hard je het hoort, van 0 tot 1. */
  volume: number;
  /** Rond 1; hoger gaat voor. */
  belang: number;
  /** Van sommige soorten klinken er hoogstens een paar tegelijk. */
  groep?: { naam: string; hoogstens: number };
}

/** Kiest wat je hoort: het hardste en belangrijkste eerst, onhoorbaar nooit. */
export function kiesStemmen<T>(kandidaten: readonly Kandidaat<T>[], speelt: (bron: T) => boolean, max = MAX_LUSSEN): Set<T> {
  const score = ({ bron, volume, belang }: Kandidaat<T>) => volume * belang * (speelt(bron) ? VOORSPRONG : 1);
  const hoorbaar = kandidaten.filter(({ volume }) => volume > HOORBAAR);
  const perGroep = new Map<string, number>();
  const past = ({ groep }: Kandidaat<T>) => {
    if (!groep) return true;
    const aantal = (perGroep.get(groep.naam) ?? 0) + 1;
    perGroep.set(groep.naam, aantal);
    return aantal <= groep.hoogstens;
  };
  return new Set(hoorbaar.sort((a, b) => score(b) - score(a)).filter(past).slice(0, max).map(({ bron }) => bron));
}
