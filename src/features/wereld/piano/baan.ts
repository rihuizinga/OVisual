import type { Noot } from '@/lib/3d/piano/liedjes';
import { klem } from '@/lib/rekenen/getal';
import { toetsenIn, ZWART, type Bereik } from './bereik';

/** Zoveel van de kortste noten passen onder elkaar in beeld. */
const NOTEN_IN_BEELD = 6;

/** Hoeveel seconden een noot onderweg is van boven naar de toetsen: bij een snel liedje korter. */
export const zichtVan = (noten: readonly Noot[]) => klem(Math.min(...noten.map(({ duur }) => duur)) * NOTEN_IN_BEELD, 1.5, 3);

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
    return { plek, breed: (zwart ? ZWART.breed : 0.86) / bereik.wit, onder: begin / zicht, hoog: (duur * 0.88) / zicht };
  });
}
