import type { Drukte, Etappe, Reis, Stopmoment, Vervoersoort } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs, NsFout } from './nsClient.ts';
import { haalStationscodes } from './stations.ts';

interface NsPunt {
  name: string;
  lat?: number;
  lng?: number;
  stationCode?: string;
  uicCode?: string;
  plannedDateTime?: string;
  actualDateTime?: string;
  plannedTrack?: string;
  actualTrack?: string;
  exitSide?: string;
}

interface NsStop {
  name: string;
  lat?: number;
  lng?: number;
  uicCode?: string;
  passing?: boolean;
  plannedDepartureDateTime?: string;
  actualDepartureDateTime?: string;
  plannedArrivalDateTime?: string;
  actualArrivalDateTime?: string;
  plannedArrivalTrack?: string;
  actualArrivalTrack?: string;
}

export interface NsLeg {
  travelType: string;
  direction?: string;
  cancelled: boolean;
  crowdForecast?: string;
  origin: NsPunt;
  destination: NsPunt;
  stops: NsStop[];
  product?: { number?: string; type?: string; longCategoryName?: string; operatorName?: string };
}

export interface NsTrip {
  uid: string;
  status: string;
  transfers: number;
  plannedDurationInMinutes: number;
  actualDurationInMinutes?: number;
  crowdForecast?: string;
  primaryMessage?: { title?: string; message?: { head?: string } };
  legs: NsLeg[];
}

export interface Reisverzoek {
  van: string;
  naar: string;
  via?: string;
  /** Tijdstip met tijdzone. */
  moment: string;
  aankomst: boolean;
  zonderTrappen: boolean;
  extraOverstaptijd: boolean;
}

const EXTRA_MINUTEN = '10';
const DRUKTE: Record<string, Drukte> = { LOW: 'rustig', MEDIUM: 'gemiddeld', HIGH: 'druk' };
const SOORTEN: Record<string, Vervoersoort> = { TRAIN: 'trein', BUS: 'bus', TRAM: 'tram', METRO: 'metro', SUBWAY: 'metro' };
const MELDINGEN: Record<string, string> = {
  CANCELLED: 'Deze reis vervalt',
  CHANGE_NOT_POSSIBLE: 'Je haalt de overstap niet',
  CHANGE_COULD_BE_POSSIBLE: 'De overstap is krap',
  ALTERNATIVE_TRANSPORT: 'Met vervangend vervoer',
  DISRUPTION: 'Storing op deze route',
  MAINTENANCE: 'Werkzaamheden op deze route',
};
const NIET_HAALBAAR = ['CANCELLED', 'CHANGE_NOT_POSSIBLE'];

const drukte = (waarde?: string): Drukte => DRUKTE[waarde ?? ''] ?? 'onbekend';

function stopmoment(
  punt: { name: string; stationCode?: string; uicCode?: string; lat?: number; lng?: number },
  gepland?: string,
  verwacht = gepland,
  geplandSpoor?: string,
  spoor = geplandSpoor,
): Stopmoment {
  return {
    halteId: punt.stationCode ?? punt.uicCode ?? punt.name,
    halte: punt.name,
    gepland: gepland ? new Date(gepland).toISOString() : '',
    verwacht: verwacht ? new Date(verwacht).toISOString() : '',
    spoor: spoor ?? null,
    spoorGewijzigd: Boolean(spoor && geplandSpoor && spoor !== geplandSpoor),
    plek: punt.lat !== undefined && punt.lng !== undefined ? { lat: punt.lat, lng: punt.lng } : null,
  };
}

const vanPunt = (punt: NsPunt) =>
  stopmoment(punt, punt.plannedDateTime, punt.actualDateTime, punt.plannedTrack, punt.actualTrack);

function tussenstop(stop: NsStop): Stopmoment {
  return stopmoment(
    stop,
    stop.plannedArrivalDateTime ?? stop.plannedDepartureDateTime,
    stop.actualArrivalDateTime ?? stop.actualDepartureDateTime,
    stop.plannedArrivalTrack,
    stop.actualArrivalTrack,
  );
}

function vertaalLeg(leg: NsLeg): Etappe {
  const lopen = leg.travelType === 'WALK' || leg.travelType === 'TRANSFER';
  const zijde = leg.destination.exitSide;
  return {
    soort: lopen ? 'lopen' : (SOORTEN[leg.product?.type ?? ''] ?? 'trein'),
    naam: lopen ? 'Lopen' : (leg.product?.longCategoryName ?? 'Trein'),
    ritnummer: lopen ? null : (leg.product?.number ?? null),
    lijn: null,
    pad: [],
    meters: null,
    vervoerder: leg.product?.operatorName ?? null,
    richting: leg.direction ?? null,
    vervalt: leg.cancelled,
    drukte: drukte(leg.crowdForecast),
    vertrek: vanPunt(leg.origin),
    aankomst: vanPunt(leg.destination),
    tussenstops: (leg.stops ?? []).slice(1, -1).filter((stop) => !stop.passing).map(tussenstop),
    uitstapzijde: zijde === 'LEFT' ? 'links' : zijde === 'RIGHT' ? 'rechts' : null,
  };
}

export function vertaalTrip(trip: NsTrip): Reis {
  return {
    id: trip.uid,
    haalbaar: !NIET_HAALBAAR.includes(trip.status),
    melding: MELDINGEN[trip.status] ?? trip.primaryMessage?.title ?? null,
    oorzaak: trip.primaryMessage?.message?.head ?? null,
    overstappen: trip.transfers,
    duurMinuten: trip.actualDurationInMinutes ?? trip.plannedDurationInMinutes,
    drukte: drukte(trip.crowdForecast),
    etappes: trip.legs.map(vertaalLeg),
  };
}

/** NS noemt tussenstops alleen met hun internationale nummer; de rest van de app werkt met stationscodes. */
export function metStationscodes(reis: Reis, codes: ReadonlyMap<string, string>): Reis {
  const metCode = (stop: Stopmoment) => ({ ...stop, halteId: codes.get(stop.halteId) ?? stop.halteId });
  return { ...reis, etappes: reis.etappes.map((etappe) => ({ ...etappe, tussenstops: etappe.tussenstops.map(metCode) })) };
}

async function vraagReizen(verzoek: Reisverzoek): Promise<Reis[]> {
  try {
    const { trips } = await haalNs<{ trips: NsTrip[] }>('/reisinformatie-api/api/v3/trips', {
      fromStation: verzoek.van,
      toStation: verzoek.naar,
      viaStation: verzoek.via,
      dateTime: verzoek.moment,
      searchForArrival: String(verzoek.aankomst),
      searchForAccessibleTrip: String(verzoek.zonderTrappen),
      addChangeTime: verzoek.extraOverstaptijd ? EXTRA_MINUTEN : undefined,
    });
    // Lukt dit niet, dan blijft de reis gewoon bruikbaar; alleen meerijden kan dan niet.
    const codes = await haalStationscodes().catch(() => new Map<string, string>());
    return trips.map((trip) => metStationscodes(vertaalTrip(trip), codes));
  } catch (fout) {
    if (fout instanceof NsFout && fout.status === 404) return [];
    throw fout;
  }
}

/** Zo lang delen reizigers met dezelfde vraag één antwoord; net korter dan de app ververst. */
const BEWAAR_MS = 55_000;
const haalGedeeld = metCache((vraag) => vraagReizen(JSON.parse(vraag) as Reisverzoek), BEWAAR_MS);

export function planReizen(verzoek: Reisverzoek): Promise<Reis[]> {
  const { van, naar, via, moment, aankomst, zonderTrappen, extraOverstaptijd } = verzoek;
  return haalGedeeld(JSON.stringify({ van, naar, via, moment, aankomst, zonderTrappen, extraOverstaptijd }));
}
