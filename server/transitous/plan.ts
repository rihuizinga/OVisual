import { afstandM } from '../../src/lib/afstand.ts';
import type { Coordinaat, Reis, Vervoersoort } from '../../src/services/ov/types.ts';
import { haalTransitous } from './client.ts';
import { vertaalReis, type Punt, type Stationzoeker, type TransitousReis } from './vertaal.ts';

export interface Plek extends Punt {
  plek: Coordinaat;
}

export interface OvVerzoek {
  van: Plek;
  naar: Plek;
  via: Plek | null;
  moment: string;
  aankomst: boolean;
  extraOverstaptijd: boolean;
  vervoer: Vervoersoort[];
}

const EXTRA_MINUTEN = '10';
const AANTAL = '5';
const VIA_BINNEN_M = 400;
const MODI: Record<Vervoersoort, string> = {
  trein: 'HIGHSPEED_RAIL,LONG_DISTANCE,NIGHT_RAIL,REGIONAL_RAIL,SUBURBAN', metro: 'SUBWAY', tram: 'TRAM', bus: 'BUS,FERRY',
};

const alsTekst = ({ lat, lng }: Coordinaat) => `${lat},${lng}`;

/** De planner kent tussenstops alleen bij haar eigen nummer. */
async function zoekStopnummer({ naam, plek }: Plek): Promise<string> {
  const stops = await haalTransitous<{ id: string; lat: number; lon: number }[]>('v1/geocode', {
    text: naam, type: 'STOP', place: alsTekst(plek), language: 'nl',
  });
  const [stop] = stops
    .map(({ id, lat, lon }) => ({ id, afstand: afstandM(plek, { lat, lng: lon }) }))
    .filter(({ afstand }) => afstand < VIA_BINNEN_M)
    .sort((a, b) => a.afstand - b.afstand);
  if (!stop) throw new Error('Tussenstop onbekend bij Transitous');
  return stop.id;
}

/** Reizen met al het openbaar vervoer, van halte tot halte. */
export async function planOv(verzoek: OvVerzoek, zoekStation: Stationzoeker): Promise<Reis[]> {
  const { van, naar, via, moment, aankomst, extraOverstaptijd, vervoer } = verzoek;
  const { itineraries } = await haalTransitous<{ itineraries: TransitousReis[] }>('v6/plan', {
    fromPlace: alsTekst(van.plek),
    toPlace: alsTekst(naar.plek),
    via: via ? await zoekStopnummer(via) : undefined,
    time: new Date(moment).toISOString(),
    arriveBy: String(aankomst),
    transitModes: vervoer.map((soort) => MODI[soort]).join(','),
    additionalTransferTime: extraOverstaptijd ? EXTRA_MINUTEN : undefined,
    numItineraries: AANTAL,
    useRoutedTransfers: 'true',
    language: 'nl',
  });
  return itineraries.flatMap((reis) => vertaalReis(reis, van, naar, zoekStation) ?? []);
}
