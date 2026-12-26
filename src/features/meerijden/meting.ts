import { volgensDienstregeling, type Ritstand, type RitStop } from './dienstregeling';

export interface Meting {
  /** Afstand langs de lijn in meters; onder nul als de trein nog voor het begin van de lijn is. */
  langs: number;
  /** In meter per seconde. */
  snelheid: number;
  /** Wanneer we deze plek voor het eerst zagen. NS meldt niet hoe oud een meting is. */
  moment: number;
  /**
   * `eerste`: we weten nog niet of de meting vers is. `loopt`: de trein is sinds de vorige meting verplaatst. `stil`: dezelfde plek als
   * net; dan staat de trein, of de meting hangt. Alleen `loopt` heet live.
   */
  staat: 'eerste' | 'loopt' | 'stil';
}

const BIJ_STOP_M = 450;
/** Langzamer dan dit staat de trein stil. */
const STAPVOETS = 2.5;
/** Verschilt een nieuwe meting minder, dan is het dezelfde. */
const ZELFDE_M = 5;
/** Zonder nieuwe melding rijden we zo lang door op de vorige. */
const GELDIG_MS = 90_000;
/** Staat een meting stil, dan is de trein gestopt of hangt de meting, zoals in een tunnel. Dat verschil is niet te zien. */
const [STIL_GELDIG_MS, HANGT_MS] = [60_000, 25_000];
const MAX_VERTRAGING_MS = 60 * 60_000;

export interface Metingen {
  laatste: Meting | null;
  /** Zoveel later dan gepland was de trein bij de laatste goede meting. */
  vertraging: number;
}

export const GEEN_METING: Metingen = { laatste: null, vertraging: 0 };

/** Verwerkt een nieuwe melding. Dezelfde plek opnieuw is geen nieuwe meting en houdt zijn oude tijd. */
export function verwerkMeting({ laatste, vertraging }: Metingen, gemeld: Omit<Meting, 'staat'>, stops: readonly RitStop[]): Metingen {
  if (laatste && Math.abs(gemeld.langs - laatste.langs) < ZELFDE_M) {
    return { laatste: { ...gemeld, moment: laatste.moment, staat: 'stil' }, vertraging };
  }
  const nieuw: Meting = { ...gemeld, staat: laatste ? 'loopt' : 'eerste' };
  return metNieuweTijden({ laatste: nieuw, vertraging }, stops);
}

/** Rekent de vertraging opnieuw uit ten opzichte van deze tijden. */
export function metNieuweTijden({ laatste }: Metingen, stops: readonly RitStop[]): Metingen {
  // Pas voorbij het beginstation weten we hoeveel later de trein echt is.
  if (!laatste || laatste.langs <= stops[0]!.langs) return { laatste, vertraging: 0 };
  const later = laatste.moment - geplandeTijd(stops, laatste.langs);
  return { laatste, vertraging: Math.max(0, Math.min(MAX_VERTRAGING_MS, later)) };
}

/** Wanneer de trein hier volgens de dienstregeling is. */
export function geplandeTijd(stops: readonly RitStop[], langs: number): number {
  let [vroeg, laat] = [stops[0]!.tijd, stops.at(-1)!.tijd];
  for (let i = 0; i < 30; i++) {
    const midden = (vroeg + laat) / 2;
    if (volgensDienstregeling(stops, midden) < langs) vroeg = midden;
    else laat = midden;
  }
  return laat;
}

/** Is deze meting nog vers genoeg om de trein naartoe te sturen? */
export function isBruikbaar(meting: Meting | null, nu: number): meting is Meting {
  if (!meting) return false;
  const geldig = meting.staat !== 'stil' ? GELDIG_MS : meting.snelheid < STAPVOETS ? STIL_GELDIG_MS : HANGT_MS;
  return nu - meting.moment < geldig;
}

/** Waar de trein volgens de meting nu is. */
export function gemetenPlek(stops: readonly RitStop[], meting: Meting, nu: number): Ritstand {
  const stop = stops.find(({ langs }) => Math.abs(langs - meting.langs) < BIJ_STOP_M);
  // De gemeten plek is op een paar honderd meter nauwkeurig; stilstaan bij een station is op de stopplek.
  if (stop && meting.snelheid < STAPVOETS) return { langs: stop.langs, snelheid: 0 };
  return { langs: meting.langs + (meting.snelheid * (nu - meting.moment)) / 1000, snelheid: meting.snelheid };
}
