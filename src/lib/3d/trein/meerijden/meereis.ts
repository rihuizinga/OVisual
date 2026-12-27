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

/** Kan de wereld dit station laten zien? `nooit`: het staat er wel, maar zonder het spoor waar de trein aankomt. */
export type MagMee = (volgende: Volgende) => boolean | 'nooit';

/** Kun je met deze trein mee, en waarheen? */
export interface Meestand {
  /** `zoekt`: we kennen het volgende station nog niet, of de wereld is het nog aan het bouwen. */
  kan: 'ja' | 'nee' | 'zoekt';
  volgende: Volgende | null;
}

export interface Reisplan {
  etappe: Etappe;
  /** De stop waar je instapt, en alle stops daarna. */
  stops: Stopmoment[];
  baan: Baan;
  volgende: Volgende;
  /** Vraagt dezelfde rit opnieuw, voor nieuwe tijden onderweg. */
  vers?: () => Promise<Etappe | null>;
}

async function maakPlan(vertrek: Vertrek, bron: Ritbron): Promise<Reisplan | null> {
  const etappe = await bron.etappe(vertrek);
  const stops = etappe ? stopsVanEtappe(etappe) : [];
  const [, stop] = stops;
  if (!etappe || !stop?.spoor) return null;
  const lijn = await bron.lijn(stops.slice(0, VOORUIT));
  const baan = lijn && maakBaan(lijn);
  if (!baan || baan.stops[1]! - baan.stops[0]! < MIN_M) return null;
  return { etappe, stops, baan, volgende: { code: stop.halteId, naam: stop.halte, spoor: stop.spoor }, vers: () => bron.etappe(vertrek) };
}

/**
 * Zoekt uit of de speler met deze trein mee kan: alleen als we het volgende station, het spoor daar en de weg ernaartoe kennen, en de
 * wereld dat station kan bouwen (`magMee`). Tot die tijd wacht de trein.
 */
export function maakMeereis(vertrek: Vertrek, bron: Ritbron | undefined, magMee: MagMee | undefined) {
  let plan: Reisplan | null = null;
  let [gevraagd, nooit] = [-Infinity, false];
  let kan: Meestand['kan'] = bron && magMee ? 'zoekt' : 'nee';
  const vond = (gevonden: Reisplan | null) => [plan, kan] = [gevonden, gevonden ? 'zoekt' : 'nee'];
  return {
    plan: () => plan,
    stand: (): Meestand => ({ kan, volgende: plan?.volgende ?? null }),
    /** Elk beeld te vragen zolang de speler binnen is. */
    mag(nu: number): boolean {
      if (!bron || !magMee) return false;
      if (!plan) {
        if (nu - gevraagd > OPNIEUW_MS) {
          gevraagd = nu;
          maakPlan(vertrek, bron).then(vond, () => vond(null));
        }
        return false;
      }
      // Niet blijven vragen: anders blijft dat station voor niets in het geheugen.
      if (nooit) return false;
      const mag = magMee(plan.volgende);
      nooit = mag === 'nooit';
      kan = nooit ? 'nee' : mag ? 'ja' : 'zoekt';
      return mag === true;
    },
  };
}
