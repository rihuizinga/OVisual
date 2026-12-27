import { plekIn, type Stuk } from './rijnet';

/** Een stuk weg op de route van een auto, met waar het begint en ophoudt. */
export interface Padstuk {
  stuk: Stuk;
  van: number;
  tot: number;
}

/** De weg die een auto rijdt. Er komt steeds een stuk bij, en wat achter hem ligt gaat eraf. */
export function maakPad(eerste: Stuk) {
  const stukken: Padstuk[] = [{ stuk: eerste, van: 0, tot: eerste.lengte }];

  const inStuk = ({ stuk, van }: Padstuk, langs: number) => plekIn(stuk.punten, langs - van);

  return {
    stukken: (): readonly Padstuk[] => stukken,
    eind: () => stukken.at(-1)!.tot,
    voeg(stuk: Stuk) {
      const van = stukken.at(-1)!.tot;
      stukken.push({ stuk, van, tot: van + stuk.lengte });
    },
    /** Waar je bent na zoveel meter; voor het begin en na het eind gaat de weg rechtdoor. */
    plekOp: (langs: number) => inStuk(stukken.find(({ tot }) => langs <= tot) ?? stukken.at(-1)!, langs),
    stukOp: (langs: number) => stukken.find(({ tot }) => langs <= tot) ?? stukken.at(-1)!,
    vergeetTot(langs: number) {
      while (stukken.length > 1 && stukken[0]!.tot < langs) stukken.shift();
    },
  };
}
export type Pad = ReturnType<typeof maakPad>;
