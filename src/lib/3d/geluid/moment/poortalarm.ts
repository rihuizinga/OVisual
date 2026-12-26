import type { Plaats } from '../../wereld/typen';
import type { Klankwereld, Motor } from '../motor/motor';
import { ALARM_S } from '../klank/station';
import { ROEP, ROEPGESPREK, type Spreker } from '../stem/bezetting';
import type { maakSpreekbuis } from '../stem/spreekbuis';

/** Iemand sprong over een poortje of glipte achter een ander aan. */
export interface Poortalarm {
  soort: 'poortalarm';
  /** Het poortje; daar komt het alarm uit. */
  plek: Plaats;
  /** De medewerker, als die ergens anders staat dan bij het poortje. */
  medewerker?: Plaats;
}

const ROEPER: Spreker = { id: 'poortmedewerker', stem: 'man', roept: true };
/** Eerst het alarm, dan pas kijkt de medewerker op. */
const [ROEP_NA_S, MOND_M] = [1.2, 1.6];

type Spreekbuis = Pick<ReturnType<typeof maakSpreekbuis>, 'laadGesprek' | 'zeg'>;

/** Laat het poortje loeien en een medewerker roepen. Nooit twee alarmen tegelijk; een alarm dat jij niet hoort, telt niet. */
export function maakPoortalarm({ tikken }: Pick<Klankwereld, 'tikken'>, motor: () => Motor | null, stem: Spreekbuis) {
  let bezig = 0;
  let mond: Plaats | null = null;
  tikken.add((sec) => {
    bezig = Math.max(0, bezig - sec);
    if (!mond || bezig > ALARM_S - ROEP_NA_S) return;
    stem.zeg(ROEP, ROEPER, mond, ROEPGESPREK);
    mond = null;
  });
  return {
    poortalarm({ plek, medewerker = plek }: Omit<Poortalarm, 'soort'>) {
      if (bezig > 0 || !motor()?.speel('poortalarm', plek, 'station')) return;
      void stem.laadGesprek(ROEPGESPREK, ROEPER);
      [bezig, mond] = [ALARM_S, { ...medewerker, y: medewerker.y + MOND_M }];
    },
  };
}
