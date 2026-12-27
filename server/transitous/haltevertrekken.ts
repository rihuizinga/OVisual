import { alleenGepland } from '../../src/lib/haltetijden.ts';
import type { Haltevertrek } from '../../src/services/ov/types.ts';
import { maakDagbudget } from '../ns/dagbudget.ts';
import { haalVoertuigen } from '../ovapi/voertuigen.ts';
import { haalTransitous } from './client.ts';

/** Het busstation bij een station, met zijn nummer in de landelijke dienstregeling. De tramhalte ernaast geeft de bron erbij. */
const HALTES: Readonly<Record<string, string>> = { DT: 'nl-OpenOV_NL:S:42076401' };

/** Genoeg voor een paar uur, zodat we tussendoor niet opnieuw hoeven te vragen. */
const AANTAL = '100';
/** Zo lang geldt wat de bron over vertraging zei; daarna staan er weer gewone tijden uit de dienstregeling. */
const VERS_MS = 5 * 60_000;
const OUD_MS = 3 * 60 * 60_000;
/** Het plannen van reizen gaat voor: hiervan krijgen de haltes hooguit dit deel. */
const magNog = maakDagbudget(Number(process.env.HALTES_MAX_PER_DAG ?? 250));

export interface TransitousVertrek {
  place: { departure?: string; scheduledDeparture?: string; track?: string; scheduledTrack?: string; pickupType?: string };
  mode: string;
  realTime: boolean;
  headsign: string;
  agencyName?: string;
  routeColor?: string;
  routeShortName?: string;
  displayName?: string;
  cancelled?: boolean;
  tripCancelled?: boolean;
  tripId: string;
}

const SOORT: Partial<Record<string, Haltevertrek['soort']>> = { BUS: 'bus', COACH: 'bus', TRAM: 'tram' };

/** Van bron naar app; null als er geen lijn of tijd bekend is, of als het hier eindigt. */
export function leesHaltevertrek(bron: TransitousVertrek): Haltevertrek | null {
  const { place, mode, realTime, headsign, agencyName, routeColor, tripId } = bron;
  const [lijn, soort] = [bron.routeShortName ?? bron.displayName, SOORT[mode]];
  if (!lijn || !soort || !place.scheduledDeparture || place.pickupType === 'NOT_ALLOWED') return null;
  const gepland = new Date(place.scheduledDeparture).toISOString();
  const live = realTime && place.departure !== undefined;
  return {
    rit: tripId, lijn, soort, bestemming: headsign, vervoerder: agencyName ?? '',
    kleur: routeColor && /^[0-9a-f]{6}$/i.test(routeColor) ? `#${routeColor.toLowerCase()}` : null,
    perron: place.track ?? place.scheduledTrack ?? null,
    gepland, verwacht: live ? new Date(place.departure!).toISOString() : gepland, live,
    vervalt: Boolean(bron.cancelled || bron.tripCancelled), plek: null,
  };
}

const bewaard = new Map<string, { sinds: number; ritten: Haltevertrek[] }>();
const lopend = new Map<string, Promise<Haltevertrek[] | null>>();

async function vraag(halte: string): Promise<Haltevertrek[]> {
  if (!magNog()) throw new Error('Dagbudget voor haltes is op');
  const { stopTimes } = await haalTransitous<{ stopTimes: TransitousVertrek[] }>('v5/stoptimes', {
    stopId: halte, n: AANTAL, mode: 'BUS,COACH,TRAM', language: 'nl',
  });
  const ritten = stopTimes.flatMap((bron) => leesHaltevertrek(bron) ?? []);
  bewaard.set(halte, { sinds: Date.now(), ritten });
  return ritten;
}

/** Null als we het echt niet weten. */
async function haalHalte(halte: string): Promise<Haltevertrek[] | null> {
  const oud = bewaard.get(halte);
  if (oud && Date.now() - oud.sinds < VERS_MS) return oud.ritten;
  const bezig = lopend.get(halte) ?? vraag(halte).catch(() => null);
  lopend.set(halte, bezig);
  const nieuw = await bezig;
  lopend.delete(halte);
  if (nieuw) return nieuw;
  return oud && Date.now() - oud.sinds < OUD_MS ? alleenGepland(oud.ritten, Date.now()) : null;
}

/** Aan het eind van een rit bij de planner staat het nummer dat ook bij de voertuigposities hoort. */
const ritnummer = (rit: string) => rit.slice(rit.lastIndexOf('_') + 1);

/** De eerstvolgende bussen en trams bij een station. Null als dat nu niet bekend is; een lege lijst als er niets rijdt. */
export async function haalHaltevertrekken(station: string): Promise<Haltevertrek[] | null> {
  const halte = HALTES[station];
  if (!halte) return [];
  const [ritten, plekVan] = await Promise.all([haalHalte(halte), haalVoertuigen()]);
  const metPlek = ritten?.map((rit) => ({ ...rit, plek: plekVan(ritnummer(rit.rit)) }));
  return metPlek?.sort((a, b) => a.verwacht.localeCompare(b.verwacht)) ?? null;
}
