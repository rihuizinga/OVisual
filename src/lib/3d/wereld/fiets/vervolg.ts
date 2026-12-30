import type { Routefietser } from '../../fiets';
import type { Werk } from '../../navigatie/werk';
import type { Punt } from '../../spoor/spoorpad';
import type { Houding, Plaats } from '../typen';

export const WERK_MS = 1.5;
/** Zo ver voor het eind van zijn rit bedenkt iemand in jouw buurt waar hij daarna heen gaat. */
const VOORUIT_M = 70;

export interface Rijder {
  rit: Routefietser;
  eind: Punt;
  verst: number;
  stil: number;
  houding: Houding | null;
  /** Waar hij hierna heen gaat. */
  verder?: Punt[] | null;
}

/** Zoekt per beeld een paar milliseconden verder naar een weg voor de volgende fietser. */
export function maakWegzoeker(begin: (ik: Plaats, vanaf?: Punt) => Werk<Punt[] | null> | null) {
  let zoekt: Werk<Punt[] | null> | null = null;
  return (ik: Plaats, vanaf?: Punt): Punt[] | null => {
    zoekt ??= begin(ik, vanaf);
    const tot = performance.now() + WERK_MS;
    while (zoekt && performance.now() < tot) {
      const stap = zoekt.next();
      if (!stap.done) continue;
      zoekt = null;
      return stap.value;
    }
    return null;
  };
}

/** Is iemand bijna klaar en kun je hem zien, dan rijdt hij door naar een volgende plek in plaats van stil te gaan staan. */
export function maakVervolg(rijders: readonly Rijder[], zoek: ReturnType<typeof maakWegzoeker>, zichtbaar: number) {
  let voor: Rijder | null = null;
  /** Geeft waar zolang hij aan het zoeken is. */
  return (ik: Plaats): boolean => {
    const bijnaKlaar = ({ rit, verder }: Rijder) => {
      const { x, z } = rit.stand();
      return !verder && rit.over() < VOORUIT_M && Math.hypot(x - ik.x, z - ik.z) < zichtbaar + VOORUIT_M;
    };
    if (!voor || !rijders.includes(voor)) voor = rijders.find(bijnaKlaar) ?? null;
    const route = voor && zoek(ik, voor.eind);
    if (route) [voor!.verder, voor] = [route, null];
    for (const rijder of rijders) {
      if (!rijder.verder || !rijder.rit.klaar()) continue;
      rijder.rit.rijdDoor(rijder.verder);
      Object.assign(rijder, { eind: rijder.verder.at(-1)!, verder: null, verst: 0, stil: 0 });
    }
    return voor !== null;
  };
}
