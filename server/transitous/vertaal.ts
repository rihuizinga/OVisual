import type { Etappe, Reis, Stopmoment, Vervoersoort } from '../../src/services/ov/types.ts';
import { minutenTussen } from '../../src/lib/nederlandseTijd.ts';
import { leesbareHalte } from '../haltes/leesbaar.ts';
import { halteId } from '../haltes/zoekHaltes.ts';
import { dunUit, leesPolylijn } from './pad.ts';

export interface TransitousPlek {
  name: string;
  lat: number;
  lon: number;
  track?: string;
  scheduledTrack?: string;
  arrival?: string;
  scheduledArrival?: string;
  departure?: string;
  scheduledDeparture?: string;
}

export interface TransitousLeg {
  mode: string;
  from: TransitousPlek;
  to: TransitousPlek;
  startTime: string;
  endTime: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  distance?: number;
  headsign?: string;
  agencyName?: string;
  routeShortName?: string;
  tripShortName?: string;
  routeColor?: string;
  cancelled?: boolean;
  intermediateStops?: TransitousPlek[];
  legGeometry: { points: string; precision?: number };
}

export interface TransitousReis {
  duration: number;
  legs: TransitousLeg[];
}

/** Begin- of eindpunt van de reis zoals de reiziger het koos. */
export interface Punt {
  id: string;
  naam: string;
}

/** Geeft de stationscode bij een plek op het spoor. */
export type Stationzoeker = (plek: { lat: number; lng: number }) => string | null;

const SOORTEN: Record<string, Vervoersoort | 'boot'> = {
  BUS: 'bus', COACH: 'bus', TRAM: 'tram', SUBWAY: 'metro', FERRY: 'boot',
};
const NAMEN = { bus: 'Bus', tram: 'Tram', metro: 'Metro', boot: 'Boot' };
const TREINNAMEN: [RegExp, string][] = [[/^ICD/, 'Intercity direct'], [/^IC/, 'Intercity'], [/^S(PR)?\d*$/, 'Sprinter']];
/** Korter dan dit lopen aan het begin of eind noemen we niet: je staat al bij de halte. */
const VLAKBIJ_M = 150;

/** "Rotterdam, Rotterdam Centraal" noemt de plaats dubbel. */
export const haltenaam = (naam: string) => leesbareHalte(naam).naam.replace(/^(.+), (?=\1\b)/, '');

const iso = (tijd: string) => new Date(tijd).toISOString();
const treinnaam = (lijn = '') => TREINNAMEN.find(([patroon]) => patroon.test(lijn))?.[1] ?? 'Trein';

function stopmoment(plek: TransitousPlek, gepland: string, verwacht: string, station: string | null): Stopmoment {
  const { name, lat, lon, track, scheduledTrack } = plek;
  return {
    halteId: station ?? halteId({ lat, lng: lon }),
    halte: haltenaam(name),
    gepland: iso(gepland),
    verwacht: iso(verwacht),
    spoor: track ?? null,
    spoorGewijzigd: Boolean(track && scheduledTrack && track !== scheduledTrack),
    plek: { lat, lng: lon },
  };
}

function vertaalLeg(leg: TransitousLeg, zoekStation: Stationzoeker): Etappe {
  const lopen = leg.mode === 'WALK';
  const soort = lopen ? 'lopen' : (SOORTEN[leg.mode] ?? 'trein');
  const trein = soort === 'trein';
  const station = ({ lat, lon }: TransitousPlek) => (trein ? zoekStation({ lat, lng: lon }) : null);
  const nummer = leg.routeShortName?.replace(/ lijn$/i, '') ?? '';
  const tussenstops = (leg.intermediateStops ?? []).flatMap((stop) => {
    const verwacht = stop.arrival ?? stop.departure;
    return verwacht ? [stopmoment(stop, stop.scheduledArrival ?? stop.scheduledDeparture ?? verwacht, verwacht, station(stop))] : [];
  });
  return {
    soort,
    naam: soort === 'lopen' ? 'Lopen' : soort === 'trein' ? treinnaam(leg.routeShortName) : NAMEN[soort],
    ritnummer: trein ? leg.tripShortName || null : null,
    lijn: trein || lopen || !nummer ? null : { nummer, kleur: leg.routeColor ? `#${leg.routeColor}` : null },
    vervoerder: leg.agencyName ?? null,
    richting: leg.headsign ?? null,
    vervalt: leg.cancelled ?? false,
    drukte: 'onbekend',
    vertrek: stopmoment(leg.from, leg.scheduledStartTime, leg.startTime, station(leg.from)),
    aankomst: stopmoment(leg.to, leg.scheduledEndTime, leg.endTime, station(leg.to)),
    tussenstops,
    pad: dunUit(leesPolylijn(leg.legGeometry.points, leg.legGeometry.precision ?? 6)),
    meters: lopen ? Math.round(leg.distance ?? 0) : null,
    uitstapzijde: null,
  };
}

const kortLopen = ({ soort, meters }: Etappe) => soort === 'lopen' && (meters ?? 0) < VLAKBIJ_M;

/** Maakt er een reis van zoals de app die kent, met de namen die de reiziger koos. */
export function vertaalReis({ legs }: TransitousReis, van: Punt, naar: Punt, zoekStation: Stationzoeker): Reis | null {
  const alles = legs.map((leg) => vertaalLeg(leg, zoekStation));
  const eerste = alles.length > 1 && kortLopen(alles[0]!) ? 1 : 0;
  const etappes = alles.slice(eerste, alles.length > 2 && kortLopen(alles.at(-1)!) ? -1 : undefined);
  const ritten = etappes.filter(({ soort }) => soort !== 'lopen');
  if (ritten.length === 0) return null;
  if (etappes[0]!.soort === 'lopen') Object.assign(etappes[0]!.vertrek, { halte: van.naam, halteId: van.id });
  if (etappes.at(-1)!.soort === 'lopen') Object.assign(etappes.at(-1)!.aankomst, { halte: naar.naam, halteId: naar.id });
  const vervalt = ritten.some((rit) => rit.vervalt);
  return {
    // Blijft gelijk als tijden verschuiven, zodat een geopende reis zichzelf terugvindt.
    id: ritten
      .map(({ naam, lijn, ritnummer, vertrek }) => [lijn?.nummer ?? naam, ritnummer, vertrek.halteId, vertrek.gepland].join('_'))
      .join('|'),
    haalbaar: !vervalt,
    melding: vervalt ? 'Deze reis vervalt' : null,
    oorzaak: null,
    overstappen: ritten.length - 1,
    duurMinuten: minutenTussen(etappes[0]!.vertrek.verwacht, etappes.at(-1)!.aankomst.verwacht),
    drukte: 'onbekend',
    etappes,
  };
}
