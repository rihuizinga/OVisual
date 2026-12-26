import { dichtstOpLijn, maakPadzoeker, type PadPlek, type Punt } from '@/lib/3d/spoor/spoorpad';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { afstandKm } from '@/lib/afstand';
import type { Coordinaat, Ritlijn } from '@/services/ov/types';

/** Rijlijn met de afstand langs het spoor als maat. */
export interface Baan {
  lengte: number;
  /** Afstand langs de lijn per stop. */
  stops: number[];
  plek: (langs: number) => Coordinaat;
  /** Waar een gemeten positie op de lijn valt; null als die er te ver naast ligt. */
  zoek: (plek: Coordinaat) => number | null;
  /** Als `zoek`, maar onder nul voor een trein die nog naar het begin van de lijn toe rijdt. */
  meet: (plek: Coordinaat) => number | null;
  /** Vlak stuk spoor in meters rond een middelpunt. */
  stuk: (van: number, tot: number, midden: Coordinaat) => Stuk;
}

export interface Stuk {
  punten: Punt[];
  /** Afstand langs de hele lijn van het eerste punt. */
  begin: number;
  /** Plek en richting voor een afstand langs de hele lijn. */
  plekOp: (langs: number) => PadPlek;
}

const MAX_ERNAAST_M = 1500;

export function maakBaan({ punten, stops }: Ritlijn): Baan {
  const plekken = punten.map(([lat, lng]) => ({ lat, lng }));
  const afstanden = [0];
  for (let i = 1; i < plekken.length; i++) afstanden.push(afstanden[i - 1]! + afstandKm(plekken[i - 1]!, plekken[i]!) * 1000);
  const lengte = afstanden.at(-1)!;

  function nummerBij(langs: number): number {
    let [laag, hoog] = [0, afstanden.length - 1];
    while (laag < hoog) {
      const midden = (laag + hoog + 1) >> 1;
      if (afstanden[midden]! <= langs) laag = midden;
      else hoog = midden - 1;
    }
    return laag;
  }

  function zoek(plek: Coordinaat): number | null {
    const naar = maakProjectie(plek);
    const dichtstbij = plekken.reduce((beste, punt, i) => (afstandKm(punt, plek) < afstandKm(plekken[beste]!, plek) ? i : beste), 0);
    const van = Math.max(0, dichtstbij - 1);
    const { afstand, langs } = dichtstOpLijn(punten.slice(van, dichtstbij + 2).map(naar), [0, 0]);
    return afstand > MAX_ERNAAST_M ? null : afstanden[van]! + langs;
  }

  return {
    lengte,
    stops: stops.map((nummer) => afstanden[nummer]!),
    plek: (langs) => plekken[nummerBij(langs)]!,
    zoek,
    meet(plek) {
      const langs = zoek(plek);
      if (langs !== null && langs > 1) return langs;
      const [totBegin, totEind] = [plekken[0]!, plekken.at(-1)!].map((einde) => afstandKm(einde, plek) * 1000) as [number, number];
      return totBegin < totEind ? -totBegin : langs;
    },
    stuk(van, tot, midden) {
      const [eerste, laatste] = [nummerBij(van), Math.min(punten.length - 1, nummerBij(tot) + 1)];
      const deel = punten.slice(Math.min(eerste, laatste - 1), laatste + 1).map(maakProjectie(midden));
      const begin = afstanden[Math.min(eerste, laatste - 1)]!;
      const zoeker = maakPadzoeker(deel);
      return { punten: deel, begin, plekOp: (langs) => zoeker(langs - begin) };
    },
  };
}
