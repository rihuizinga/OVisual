import type { Coordinaat, Vertrek, Vertrekreden } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs } from './nsClient.ts';
import { haalStations } from './stations.ts';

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

export function leesVertrek(ns: NsVertrek, plekVan: (uic: string) => Coordinaat | null): Vertrek {
  const meldingen = (ns.messages ?? []).map(({ message }) => message).filter((melding) => !OVERSTAPTIP.test(melding));
  const via = ns.routeStations ?? [];
  const spoor = ns.actualTrack ?? ns.plannedTrack ?? null;
  return {
    rit: ns.product.number,
    naam: ns.product.longCategoryName ?? 'Trein',
    vervoerder: ns.product.operatorName ?? null,
    bestemming: ns.direction ?? 'Onbekend',
    via: via.map(({ mediumName }) => mediumName),
    richting: via[0] ? plekVan(via[0].uicCode) : null,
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

export async function haalVertrekken(station: string): Promise<Vertrek[]> {
  const [vertrekken, stations] = await Promise.all([haalVertrekbord(station), haalStations()]);
  const perUic = new Map(stations.map((plaats) => [plaats.UICCode, { lat: plaats.lat, lng: plaats.lng }]));
  return vertrekken.map((vertrek) => leesVertrek(vertrek, (uic) => perUic.get(uic) ?? null));
}
