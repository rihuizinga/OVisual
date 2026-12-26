import type { Etappe, Ritlijn, Stopmoment, Vertrek } from '@/services/ov/types';
import { maakBaan, type Baan } from '../../rit/baan';
import { stopsVanEtappe } from '../../rit/dienstregeling';

/** Wegrijden en aankomen kosten samen ruim 1200 meter; is de weg korter dan dit, dan past er niets tussen. */
const MIN_M = 1500;
const OPNIEUW_MS = 30_000;
/** Zoveel stops halen we op: dan ligt er ook voorbij het volgende station nog spoor. */
const VOORUIT = 3;

export interface Ritbron {
  /** De rest van deze rit vanaf dit station; null als die niet te vinden is. */
  etappe: (vertrek: Vertrek) => Promise<Etappe | null>;
  lijn: (stops: readonly Stopmoment[]) => Promise<Ritlijn | null>;
}

/** Het volgende station van een trein. */
export interface Volgende {
  code: string;
  naam: string;
  spoor: string;
}

export interface Reisplan {
  etappe: Etappe;
  /** De stop waar je instapt, en alle stops daarna. */
  stops: Stopmoment[];
  baan: Baan;
  volgende: Volgende;
}

async function maakPlan(vertrek: Vertrek, bron: Ritbron): Promise<Reisplan | null> {
  const etappe = await bron.etappe(vertrek);
  const stops = etappe ? stopsVanEtappe(etappe) : [];
  const [, stop] = stops;
  if (!etappe || !stop?.spoor) return null;
  const lijn = await bron.lijn(stops.slice(0, VOORUIT));
  const baan = lijn && maakBaan(lijn);
  if (!baan || baan.stops[1]! - baan.stops[0]! < MIN_M) return null;
  return { etappe, stops, baan, volgende: { code: stop.halteId, naam: stop.halte, spoor: stop.spoor } };
}

/**
 * Zoekt uit of de speler met deze trein mee kan: alleen als we het volgende station, het spoor daar en de weg ernaartoe kennen, en de
 * wereld dat station kan bouwen (`magMee`). Tot die tijd wacht de trein.
 */
export function maakMeereis(vertrek: Vertrek, bron: Ritbron | undefined, magMee: ((volgende: Volgende) => boolean) | undefined) {
  let plan: Reisplan | null = null;
  let gevraagd = -Infinity;
  return {
    plan: () => plan,
    /** Elk beeld te vragen zolang de speler binnen is. */
    mag(nu: number): boolean {
      if (bron && magMee && !plan && nu - gevraagd > OPNIEUW_MS) {
        gevraagd = nu;
        maakPlan(vertrek, bron).then((gevonden) => (plan = gevonden), () => {});
      }
      return plan !== null && magMee!(plan.volgende);
    },
  };
}
