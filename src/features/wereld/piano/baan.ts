import type { Noot } from '@/lib/3d/piano/liedjes';
import { klem } from '@/lib/rekenen/getal';
import { toetsenIn, type Bereik } from './bereik';

/** Zoveel van de kortste noten passen onder elkaar in beeld. */
const NOTEN_IN_BEELD = 10;

/** Hoeveel seconden een noot onderweg is van boven naar de toetsen: bij een snel liedje korter. */
export const zichtVan = (noten: readonly Noot[]) => klem(Math.min(...noten.map(({ duur }) => duur)) * NOTEN_IN_BEELD, 2, 4);

export interface Baannoot {
  /** Waar de noot ligt, in delen van de hele baan; `onder` telt vanaf de toetsen. */
  plek: number;
  breed: number;
  onder: number;
  hoog: number;
}

/** Waar elke noot ligt als het liedje begint. Schuift de baan een hele hoogte omlaag, dan is er `zicht` voorbij. */
export function legNoten(noten: readonly Noot[], bereik: Bereik, zicht: number): Baannoot[] {
  const toetsen = new Map(toetsenIn(bereik).map((een) => [een.toets, een]));
  return noten.map(({ toets, begin, duur }) => {
    const { plek, zwart } = toetsen.get(toets)!;
    // Een kiertje, zodat twee dezelfde noten na elkaar niet één lange lijken.
    return { plek, breed: (zwart ? 0.5 : 0.62) / bereik.wit, onder: begin / zicht, hoog: (duur * 0.88) / zicht };
  });
}

/** Welke noten je moet tekenen in dit stuk van het liedje; één stuk is een hele baan hoog. */
export const isDichtbij = ({ onder, hoog }: Baannoot, stuk: number) => onder + hoog > stuk - 0.5 && onder < stuk + 2.5;

/** De laatste noten die raak waren; alleen die geven nog licht. */
export const laatsteRaak = (uitslag: string, aantal: number) =>
  [...uitslag].flatMap((slag, i) => (slag === 'r' ? [i] : [])).slice(-aantal);

/** Hoeveel noten er nu achter elkaar raak zijn. */
export const opRij = (uitslag: string) => /r*(?=\.*$)/.exec(uitslag)![0].length;

/** Waar de dunne lijnen lopen: links van elke C en elke F, waar geen zwarte toets tussen zit. */
export function lijnen(bereik: Bereik): number[] {
  const half = 0.5 / bereik.wit;
  return toetsenIn(bereik).filter(({ toets, plek }) => [0, 5].includes(toets % 12) && plek > 2 * half).map(({ plek }) => plek - half);
}
