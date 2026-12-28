import { kleurOp, strookVan, type Lichtplek } from '../../omgeving/straatbeeld';
import type { Rijnet } from './rijnet';
import { HARD_MS2 } from './zicht';

/** Hier wacht je voor een stoplicht: zo ver voor de paal. */
const VOOR_PAAL_M = 1.5;

export interface Stopstreep {
  /** Meters vanaf het begin van de strook. */
  langs: number;
  /** Mag je nu niet door? Bij geel ook niet, als je nog kunt stoppen. */
  dicht: () => boolean;
}
export type Stopstrepen = (strook: string) => readonly Stopstreep[];

/** Zoekt bij elk stoplicht de rijstrook die ernaar kijkt. */
export function maakStopstrepen({ stroken }: Pick<Rijnet, 'stroken'>, lichten: readonly Lichtplek[], klok: () => number): Stopstrepen {
  const perStrook = new Map<string, Stopstreep[]>();
  const lijnen = stroken.map(({ punten }) => punten);
  for (const licht of lichten.filter(({ soort }) => soort === 'auto')) {
    const strook = strookVan([licht.x, licht.z], (licht.hoek * 180) / Math.PI, lijnen);
    if (!strook) continue;
    const { id } = stroken[strook.nummer]!;
    const streep = { langs: Math.max(0, strook.langs - VOOR_PAAL_M), dicht: () => kleurOp(licht, klok()) !== 'groen' };
    perStrook.set(id, [...(perStrook.get(id) ?? []), streep]);
  }
  return (strook) => perStrook.get(strook) ?? [];
}

/** Hoeveel meter er nog is tot een rood licht op deze strook; null als je door mag of niet meer kunt stoppen. */
export function totRood(strepen: readonly Stopstreep[], langs: number, snelheid: number): number | null {
  const ruimtes = strepen.filter(({ dicht }) => dicht()).map((streep) => streep.langs - langs)
    .filter((ruimte) => ruimte >= 0 && ruimte > snelheid ** 2 / (2 * HARD_MS2) - 0.3);
  return ruimtes.length > 0 ? Math.min(...ruimtes) : null;
}
