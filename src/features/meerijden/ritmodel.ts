import type { Etappe, Stopmoment } from '@/services/ov/types';

export interface RitStop {
  naam: string;
  /** Afstand langs de lijn, in meters. */
  langs: number;
  /** Verwachte vertrektijd bij de eerste stop, daarna de aankomsttijd, in milliseconden. */
  tijd: number;
}

export interface Meting {
  langs: number;
  /** In meter per seconde. */
  snelheid: number;
  moment: number;
}

export interface Ritstand {
  langs: number;
  snelheid: number;
}

const STILSTAND_S = 40;
const OPTREKKEN = 0.7;
const REMMEN = 1;
const MAX_SNELHEID = 45;
/** Verder ernaast is bijsturen ongeloofwaardig; dan verspringt de trein. */
const SPRONG_M = 1500;
const BIJSTUREN_S = 12;
const METING_GELDIG_MS = 90_000;
const BIJ_STOP_M = 450;
const STAPVOETS = 2.5;

export function stopsVanEtappe({ vertrek, tussenstops, aankomst }: Etappe): Stopmoment[] {
  return [vertrek, ...tussenstops, aankomst];
}

const vloeiend = (t: number) => t * t * (3 - 2 * t);

/** Plek volgens de dienstregeling, met optrekken en remmen tussen twee stops. */
export function volgensDienstregeling(stops: readonly RitStop[], nu: number): number {
  const volgende = stops.findIndex(({ tijd }) => tijd > nu);
  if (volgende === 0) return stops[0]!.langs;
  if (volgende === -1) return stops.at(-1)!.langs;
  const [van, naar] = [stops[volgende - 1]!, stops[volgende]!];
  const vertrek = volgende === 1 ? van.tijd : van.tijd + STILSTAND_S * 1000;
  const deel = Math.max(0, Math.min(1, (nu - vertrek) / Math.max(1, naar.tijd - vertrek)));
  return van.langs + (naar.langs - van.langs) * vloeiend(deel);
}

export const isBruikbaar = (meting: Meting | null, nu: number): meting is Meting =>
  meting !== null && nu - meting.moment < METING_GELDIG_MS;

/** Waar de trein nu ongeveer hoort te zijn. */
function doelPlek(stops: readonly RitStop[], meting: Meting | null, nu: number): Ritstand {
  if (!isBruikbaar(meting, nu)) {
    const langs = volgensDienstregeling(stops, nu);
    return { langs, snelheid: volgensDienstregeling(stops, nu + 1000) - langs };
  }
  const stop = stops.find(({ langs }) => Math.abs(langs - meting.langs) < BIJ_STOP_M);
  // De gemeten plek is op een paar honderd meter nauwkeurig; stilstaan bij een station is op de stopplek.
  if (stop && meting.snelheid < STAPVOETS) return { langs: stop.langs, snelheid: 0 };
  return { langs: meting.langs + (meting.snelheid * (nu - meting.moment)) / 1000, snelheid: meting.snelheid };
}

/** Zet de trein een stukje verder: vloeiend, nooit achteruit en nooit voorbij het eindpunt. */
export function volgendeStand(stand: Ritstand | null, stops: readonly RitStop[], meting: Meting | null, nu: number, dt: number): Ritstand {
  const doel = doelPlek(stops, meting, nu);
  const eind = stops.at(-1)!.langs;
  const binnen = (langs: number) => Math.max(stops[0]!.langs, Math.min(eind, langs));
  const fout = stand ? binnen(doel.langs) - stand.langs : Infinity;
  if (!stand || Math.abs(fout) > SPRONG_M) return { langs: binnen(doel.langs), snelheid: doel.snelheid };
  let gewenst = Math.max(0, Math.min(MAX_SNELHEID, doel.snelheid + fout / BIJSTUREN_S));
  // Rem op tijd voor een plek waar de trein stilstaat.
  if (doel.snelheid < 0.1) gewenst = Math.min(gewenst, Math.sqrt(2 * REMMEN * Math.max(0, fout)));
  const snelheid = Math.max(stand.snelheid - REMMEN * dt, Math.min(stand.snelheid + OPTREKKEN * dt, gewenst));
  return { langs: binnen(stand.langs + Math.max(0, snelheid) * dt), snelheid: Math.max(0, snelheid) };
}

export interface Ritinfo {
  kmPerUur: number;
  /** Null na aankomst op het eindpunt. */
  volgende: { naam: string; km: number; tijd: number } | null;
  /** Station waar de trein nu stilstaat. */
  station: string | null;
}

export function ritinfo({ langs, snelheid }: Ritstand, stops: readonly RitStop[]): Ritinfo {
  const staatStil = snelheid < 0.5;
  const station = staatStil ? stops.find((stop) => Math.abs(stop.langs - langs) < 60) : undefined;
  const volgende = stops.find((stop) => stop !== station && stop.langs > langs + 5);
  return {
    kmPerUur: Math.round(snelheid * 3.6),
    station: station?.naam ?? null,
    volgende: volgende ? { naam: volgende.naam, km: (volgende.langs - langs) / 1000, tijd: volgende.tijd } : null,
  };
}
