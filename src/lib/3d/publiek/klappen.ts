import type { Toeval } from '@/lib/rekenen/toeval';

/** `voorzichtig` is een paar losse klapjes, voor als iemand halverwege ophoudt. */
export type Klapwijze = 'vol' | 'voorzichtig';

/** Niemand begint gelijk: de eerste is er vlug bij, een ander moet eerst zijn hand vrijmaken. */
const BEGIN_S = [0.25, 1.5] as const;
const [DUUR_S, TEL_S] = [[2.8, 5.2], [0.23, 0.33]] as const;
const [KLAPJES, RUSTIG_S] = [[2, 4], 0.46] as const;
/** Zoveel wijkt elke klap af van iemands eigen maat, en zoveel trager zijn de laatste klappen. */
const [SLORDIG, UITLOPEN] = [0.14, 0.7];
/** Zoveel seconden voor de eerste klap gaan de handen omhoog, en na de laatste weer naar beneden. */
const [OPTILLEN_S, ZAKKEN_S] = [0.35, 0.15];

export interface Klapstand {
  /** Hoe ver de handen open zijn: 0 is tegen elkaar. Null als de handen nog of weer gewoon hangen. */
  open: number | null;
  /** Hoeveel klappen er al geweest zijn; elke nieuwe klinkt op dat moment. */
  geklapt: number;
  klaar: boolean;
}

const tussen = (toeval: Toeval, [van, tot]: readonly [number, number]) => van + toeval() * (tot - van);

/** De momenten waarop één persoon klapt, in seconden na het slot van de muziek. */
export function klapmomenten(wijze: Klapwijze, toeval: Toeval): number[] {
  const momenten = [tussen(toeval, BEGIN_S)];
  const tel = wijze === 'vol' ? tussen(toeval, TEL_S) : RUSTIG_S;
  const eind = wijze === 'vol' ? momenten[0]! + tussen(toeval, DUUR_S) : Infinity;
  const aantal = wijze === 'vol' ? Infinity : Math.round(tussen(toeval, KLAPJES));
  while (momenten.length < aantal && momenten.at(-1)! < eind) {
    const laat = wijze === 'vol' ? Math.max(0, 1 - (eind - momenten.at(-1)!)) * UITLOPEN : 0;
    momenten.push(momenten.at(-1)! + tel * (1 + laat) * (1 + (toeval() - 0.5) * SLORDIG));
  }
  return momenten;
}

/** Eén paar handen dat klapt. Beeld en geluid lezen dezelfde stand, dus je hoort de klap als de handen elkaar raken. */
export function maakKlapper(wijze: Klapwijze, toeval: Toeval) {
  const momenten = klapmomenten(wijze, toeval);
  const [eerste, laatste] = [momenten[0]!, momenten.at(-1)!];
  let [sec, geklapt] = [0, 0];

  function open(): number | null {
    if (sec < eerste - OPTILLEN_S || sec > laatste + ZAKKEN_S) return null;
    if (geklapt === 0) return Math.min(1, (eerste - sec) / OPTILLEN_S);
    if (geklapt === momenten.length) return (sec - laatste) / ZAKKEN_S * 0.4;
    const [van, tot] = [momenten[geklapt - 1]!, momenten[geklapt]!];
    return Math.sin((Math.PI * (sec - van)) / (tot - van));
  }

  return {
    /** Een stap verder in de tijd. */
    ververs(stap: number): Klapstand {
      sec += stap;
      while (geklapt < momenten.length && momenten[geklapt]! <= sec) geklapt++;
      return { open: open(), geklapt, klaar: sec > laatste + ZAKKEN_S };
    },
  };
}

export type Klapper = ReturnType<typeof maakKlapper>;
