import type { Toeval } from '@/lib/rekenen/toeval';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import type { TreinZitplek } from '../../trein/loopvlakken';
import type { Plaats } from '../../wereld/typen';
import { ver } from '../plek/meten';
import type { Reiziger } from '../typen';
import { leesDeuren, rondDeur, type Deur } from './deuren';

/** Bij het fluitje, 15 seconden voor het vertrek, is iedereen binnen. Zo lang van tevoren gaat de laatste de deur door. */
export const LAATSTE_SEC = 19;
/** Zoveel tijd kost iedere volgende bij dezelfde deur. */
export const PER_PERSOON_SEC = 2;
/** Zo dicht op elkaar wachten mensen bij een deur. */
export const ELKAAR_M = 0.6;
/** Een deur met een rij is even veel waard als zoveel meter verder lopen. */
const RIJ_M = 4;
const [STOEL_VRIJ_M, STOEL_DICHTBIJ_M, STOELEN] = [0.55, 14, 8];
/** Stoelen op een andere verdieping zijn verder dan ze lijken. */
const TREDE_M = 4;

interface Opzet {
  toeval: Toeval;
  ik: () => Plaats;
  /** Iedereen die nu met een trein bezig is. */
  ritten: () => readonly Reiziger[];
}

/** Kiest een deur en een stoel, zoals je dat zelf ook doet: dichtbij, en waar geen rij staat. */
export function maakKeuze({ toeval, ik, ritten }: Opzet) {
  /** De deur die het snelst gaat, als dat nog lukt. `samen` is met hoeveel mensen iemand is. */
  function kiesDeur(halte: Haltetrein, r: Reiziger, samen: number): Deur | null {
    let [beste, minst]: [Deur | null, number] = [null, Infinity];
    for (const deur of leesDeuren(halte)) {
      const weg = ver(rondDeur(halte, deur).buiten, r.loper.plek);
      const rij = ritten().filter(({ rit }) => rit!.deur === deur.id).length;
      const opTijd = weg / r.tempo + (rij + samen) * PER_PERSOON_SEC < halte.nog - LAATSTE_SEC;
      if (opTijd && weg + rij * RIJ_M < minst) [beste, minst] = [deur, weg + rij * RIJ_M];
    }
    return beste;
  }

  function kiesStoel(halte: Haltetrein, vanaf: Plaats, ookBezet: readonly TreinZitplek[] = []): TreinZitplek | undefined {
    const bezet = new Set([...ritten().map(({ rit }) => rit!.stoel), ...ookBezet.map(({ id }) => id)]);
    const weg = ({ gang }: TreinZitplek) => Math.hypot(gang.x - vanaf.x, gang.z - vanaf.z) + Math.abs(gang.y - vanaf.y) * TREDE_M;
    const kansen = halte.trein.zitplekken.filter((stoel) =>
      !bezet.has(stoel.id) && weg(stoel) < STOEL_DICHTBIJ_M && ver(stoel, ik()) > STOEL_VRIJ_M);
    // Niet allemaal dezelfde bank: een van de dichtstbijzijnde.
    const dichtbij = kansen.sort((a, b) => weg(a) - weg(b)).slice(0, STOELEN);
    return dichtbij[Math.floor(toeval() * dichtbij.length)];
  }

  return { kiesDeur, kiesStoel };
}
