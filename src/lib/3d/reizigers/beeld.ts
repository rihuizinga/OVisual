import { maakPersonages } from '../personage/personages';
import type { Plaats } from '../wereld/typen';
import type { Kleerkast } from './kleerkast';
import type { Reiziger } from './typen';

const VERBORGEN_Y = -500;
/** Van iets hoger gemeten telt alleen wie echt voor je neus staat als dichtbij: dat scheelt de helft van het tekenwerk. */
const HOGER_M = 4;

/** Tekent alle reizigers samen, met één set tekenopdrachten. Wie je niet ziet, tekenen we niet. */
export function maakBeeld(reizigers: readonly Reiziger[], kleerkast: Kleerkast) {
  const personages = maakPersonages(reizigers.map(({ uiterlijk }) => uiterlijk));
  // Alles één keer aantrekken, zodat elk kledingstuk al getekend is voordat iemand het echt draagt.
  for (const uiterlijk of kleerkast.alles) personages.zetUiterlijk(0, uiterlijk);
  const zichtbaar = reizigers.map(() => true);
  return {
    groep: personages.groep,
    kleed: ({ nr, uiterlijk }: Reiziger) => personages.zetUiterlijk(nr, uiterlijk),
    /** `sec` is de tijd sinds iemand voor het laatst bewoog; 0 als dat dit beeld niet gebeurde. */
    zet(r: Reiziger, sec: number, teken: boolean) {
      const { nr, houding } = r;
      const zie = r.aanwezig && teken;
      if (zie && (sec > 0 || !zichtbaar[nr])) personages.zet(nr, houding, zichtbaar[nr] ? sec : 0);
      else if (!zie && zichtbaar[nr]) personages.zet(nr, { ...houding, y: VERBORGEN_Y, trap: undefined }, 0);
      zichtbaar[nr] = zie;
    },
    klaar: ({ x, y, z }: Plaats) => personages.klaar({ x, y: y + HOGER_M, z }),
    opruimen: personages.opruimen,
  };
}

export type Beeld = ReturnType<typeof maakBeeld>;
