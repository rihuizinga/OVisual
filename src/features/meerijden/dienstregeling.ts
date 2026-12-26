import type { Etappe, Stopmoment } from '@/services/ov/types';

export interface RitStop {
  naam: string;
  /** Afstand langs de lijn, in meters. */
  langs: number;
  /** Verwachte vertrektijd bij de eerste stop, daarna de aankomsttijd, in milliseconden. */
  tijd: number;
}

export interface Ritstand {
  langs: number;
  snelheid: number;
}

const STILSTAND_S = 40;

export function stopsVanEtappe({ vertrek, tussenstops, aankomst }: Etappe): Stopmoment[] {
  return [vertrek, ...tussenstops, aankomst];
}

/** De verwachte tijden van een nieuwere versie van dezelfde etappe; null als de stops niet meer dezelfde zijn. */
export function nieuweTijden(stops: readonly Stopmoment[], vers: Etappe): number[] | null {
  const nieuw = stopsVanEtappe(vers);
  if (nieuw.length !== stops.length || nieuw.some(({ halteId }, i) => halteId !== stops[i]!.halteId)) return null;
  return nieuw.map(({ verwacht }) => Date.parse(verwacht));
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
