import type { Coordinaat, Vertrek, Vertrekreden } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs } from './nsClient.ts';
import { haalStations, type NsStation } from './stations.ts';

export interface NsVertrek {
  direction?: string;
  plannedDateTime: string;
  actualDateTime?: string;
  plannedTrack?: string;
  actualTrack?: string;
  product: { number: string; longCategoryName?: string; operatorName?: string };
  cancelled?: boolean;
  routeStations?: { uicCode: string; mediumName: string }[];
  messages?: { message: string }[];
  departureStatus: string;
}

/** Het vertrekbord van een station zoals NS het geeft. */
export const haalVertrekbord = metCache(
  async (station) =>
    (await haalNs<{ payload: { departures: NsVertrek[] } }>('/reisinformatie-api/api/v2/departures', { station })).payload
      .departures,
  15_000,
);

const REDENEN: [Vertrekreden, RegExp][] = [
  ['werk', /werkzaamheden/i],
  ['storing', /storing|defect/i],
];

/** "08:24 IC31 Venlo spoor 18 eerder in 's-Hertogenbosch" gaat over een andere trein, niet over deze. */
const OVERSTAPTIP = /^\d\d:\d\d .* eerder in /;

/** Alleen redenen die NS zelf noemt. Aanrijdingen en andere ernstige zaken beelden we bewust niet uit. */
export function bepaalReden(meldingen: string[]): Vertrekreden | null {
  return REDENEN.find(([, woord]) => meldingen.some((melding) => woord.test(melding)))?.[0] ?? null;
}

/** `plekVan` zoekt een station op nummer of op naam. */
export function leesVertrek(ns: NsVertrek, plekVan: (station: string) => Coordinaat | null): Vertrek {
  const meldingen = (ns.messages ?? []).map(({ message }) => message).filter((melding) => !OVERSTAPTIP.test(melding));
  const via = ns.routeStations ?? [];
  const spoor = ns.actualTrack ?? ns.plannedTrack ?? null;
  return {
    rit: ns.product.number,
    naam: ns.product.longCategoryName ?? 'Trein',
    vervoerder: ns.product.operatorName ?? null,
    bestemming: ns.direction ?? 'Onbekend',
    via: via.map(({ mediumName }) => mediumName),
    // Zonder haltes onderweg is de eindbestemming de eerste halte.
    richting: plekVan(via[0]?.uicCode ?? ns.direction ?? ''),
    gepland: new Date(ns.plannedDateTime).toISOString(),
    verwacht: new Date(ns.actualDateTime ?? ns.plannedDateTime).toISOString(),
    spoor,
    spoorGewijzigd: Boolean(ns.plannedTrack && ns.actualTrack && ns.plannedTrack !== ns.actualTrack),
    vervalt: ns.cancelled ?? false,
    meldingen,
    reden: bepaalReden(meldingen),
    opStation: ns.departureStatus === 'ON_STATION',
  };
}

/** Zoekt een ander station op nummer of volledige naam. Eindigt een trein op dit station zelf, dan wijst dat geen richting aan. */
export function maakPlekzoeker(stations: readonly Pick<NsStation, 'code' | 'UICCode' | 'namen' | 'lat' | 'lng'>[], hier: string) {
  const plekken = new Map(stations.filter(({ code }) => code !== hier.toUpperCase())
    .flatMap(({ UICCode, namen, lat, lng }) => [UICCode, namen.lang].map((wie) => [wie, { lat, lng }] as const)));
  return (station: string): Coordinaat | null => plekken.get(station) ?? null;
}

export async function haalVertrekken(station: string): Promise<Vertrek[]> {
  const [vertrekken, stations] = await Promise.all([haalVertrekbord(station), haalStations()]);
  const plekVan = maakPlekzoeker(stations, station);
  return vertrekken.map((vertrek) => leesVertrek(vertrek, plekVan));
}
