import type { Drukte } from '@/services/ov/types';
import { feestdag } from '@/lib/feestdagen';
import type { Karakter } from './gesprekken';
import type { Uiterlijk } from './mensvorm';

const FACTOR: Record<Drukte, number> = { onbekend: 1, rustig: 0.5, gemiddeld: 1, druk: 1.6 };
const HOOGSTENS = 150;
const METER_PER_MENS = 4;

/** Reizigers op een gewoon groot station, per uur van de dag. */
function perUur(uur: number, weekend: boolean): number {
  if (uur < 5) return 5;
  if (uur < 6 || uur >= 23) return 16;
  if (!weekend && ((uur >= 7 && uur < 9) || (uur >= 16 && uur < 19))) return 110;
  return uur >= 20 ? 36 : 64;
}

/** Schatting: NS deelt niet hoeveel mensen er op een station zijn, wel hoe druk ze een trein verwacht. */
export function schatMensen({ drukte, moment, perronmeters }: { drukte: Drukte; moment: Date; perronmeters: number }): number {
  const [uur, dag] = [moment.getHours(), moment.getDay()];
  const aantal = perUur(uur, dag === 0 || dag === 6) * FACTOR[drukte];
  return Math.round(Math.min(aantal, HOOGSTENS, perronmeters / METER_PER_MENS));
}

/** Deel van de stoelen dat bezet is, naar de verwachte drukte van NS. */
const BEZET: Record<Drukte, number> = { onbekend: 0.3, rustig: 0.18, gemiddeld: 0.35, druk: 0.7 };

export const schatZitters = (drukte: Drukte, stoelen: number) => Math.min(HOOGSTENS, Math.round(stoelen * BEZET[drukte]));

const JASSEN = ['#2b3a55', '#1f2024', '#5b4a3a', '#7a2e2e', '#3d5a45', '#8a8577', '#c7a24a', '#46506b', '#93566a', '#d8d3c6'];
const BROEKEN = ['#1d2433', '#2f3f5c', '#24211f', '#4a4338', '#3a3d45'];
const HUIDEN = ['#f0c9a8', '#d9a57c', '#a86f47', '#7a4a2e', '#4f2f1f', '#e6b893'];
const HAREN = ['#1a1412', '#3a2618', '#6b4525', '#b98a4a', '#8d8a86', '#a8472a', '#e6e2da'];
const KARAKTERS: Karakter[] = ['vriendelijk', 'vriendelijk', 'dromerig', 'gehaast', 'onbeschoft'];

/** Toeval dat elke keer hetzelfde is, zodat iemand niet van jas wisselt als je terugkomt. */
export function maakToeval(begin: number): () => number {
  let stand = begin;
  return () => {
    stand = (stand * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return stand / 4_294_967_296;
  };
}

export const kiesUit = <T>(lijst: readonly T[], toeval: () => number): T => lijst[Math.floor(toeval() * lijst.length)]!;

/** Op feestdagen loopt een deel van de mensen verkleed: een kerstmuts of een oranje jas. */
export function maakUiterlijk(toeval: () => number, feest = feestdag(Date.now())): Uiterlijk {
  const verkleed = toeval() < 0.4;
  return {
    ...gewoon(toeval),
    ...(verkleed && feest === 'kerst' && { haar: '#c4142b', muts: true }),
    ...(verkleed && feest === 'koningsdag' && { jas: '#ff7a00' }),
  };
}

function gewoon(toeval: () => number): Uiterlijk {
  return {
    jas: kiesUit(JASSEN, toeval),
    broek: kiesUit(BROEKEN, toeval),
    huid: kiesUit(HUIDEN, toeval),
    haar: kiesUit(HAREN, toeval),
    lengte: 0.92 + toeval() * 0.17,
  };
}

export const kiesKarakter = (toeval: () => number): Karakter => kiesUit(KARAKTERS, toeval);
