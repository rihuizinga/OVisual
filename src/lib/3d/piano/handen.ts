import type { Handplekken } from '../personage/beweging/hand/klavier';
import type { Plaats } from '../wereld/typen';
import { EERSTE, LAATSTE } from './maten';
import type { Stationspiano } from './zetPiano';

/** In rust liggen de handen allebei een klein octaaf uit het midden, vlak boven de toetsen. */
const RUST: [number, number] = [55, 69];
const [ZWEEF_M, DRUK_M] = [0.018, 0.004];
/** Vanaf hier pakt de rechterhand het, tenzij die net ergens anders is. */
const MIDDEN = 60;
/** Zo ver kan één hand grijpen, in halve tonen. */
const SPAN = 12;

/** Verdeelt wat er ingedrukt is over twee handen. */
export function verdeel(diep: readonly number[]): [readonly number[], readonly number[]] {
  if (diep.length === 0) return [[], []];
  const [laag, hoog] = [diep[0]!, diep.at(-1)!];
  if (hoog - laag <= SPAN) return (laag + hoog) / 2 >= MIDDEN ? [[], diep] : [diep, []];
  const midden = (laag + hoog) / 2;
  return [diep.filter((toets) => toets < midden), diep.filter((toets) => toets >= midden)];
}

/** Laat de handen naar de toetsen gaan die klinken, en daar blijven tot er iets anders komt. */
export function maakHandvolger(piano: Pick<Stationspiano, 'vinger'>) {
  const plekken = RUST.map((toets) => ({ toets, hoogte: ZWEEF_M }));
  const plek = ({ toets, hoogte }: { toets: number; hoogte: number }): Plaats => {
    const hier = piano.vinger(Math.min(LAATSTE, Math.max(EERSTE, toets)));
    return { ...hier, y: hier.y + hoogte };
  };
  const nu = (): Handplekken => [plek(plekken[0]!), plek(plekken[1]!)];
  return {
    nu,
    ververs(diep: readonly number[]): Handplekken {
      verdeel(diep).forEach((toetsen, i) => {
        const hand = plekken[i]!;
        hand.hoogte = toetsen.length > 0 ? -DRUK_M : ZWEEF_M;
        if (toetsen.length > 0) hand.toets = toetsen[Math.floor(toetsen.length / 2)]!;
      });
      // Handen gaan nooit door elkaar: de ander schuift een stukje op.
      const [links, rechts] = [plekken[0]!, plekken[1]!];
      if (rechts.toets - links.toets < 5) {
        if (rechts.hoogte < 0) links.toets = rechts.toets - 7;
        else rechts.toets = links.toets + 7;
      }
      return nu();
    },
  };
}
