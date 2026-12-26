import type { Halte } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs } from './nsClient.ts';

export interface NsStation {
  code: string;
  UICCode: string;
  land: string;
  lat: number;
  lng: number;
  namen: { lang: string; middel: string; kort: string };
  synoniemen: string[];
  stationType: string;
}

const MAX_RESULTATEN = 6;
const LANDEN: Record<string, string> = {
  D: 'Duitsland', B: 'België', F: 'Frankrijk', GB: 'Verenigd Koninkrijk', A: 'Oostenrijk', CH: 'Zwitserland',
};
/** Belangrijkste stations eerst. */
const TYPEN = ['MEGA', 'KNOOPPUNT_INTERCITY', 'INTERCITY', 'KNOOPPUNT_SNELTREIN', 'SNELTREIN', 'KNOOPPUNT_STOPTREIN'];

export const haalStations = metCache(
  async () => (await haalNs<{ payload: NsStation[] }>('/reisinformatie-api/api/v2/stations')).payload,
  24 * 60 * 60 * 1000,
);

/** Van internationaal stationsnummer naar stationscode. */
export async function haalStationscodes(): Promise<Map<string, string>> {
  return new Map((await haalStations()).map(({ UICCode, code }) => [UICCode, code]));
}

function woorden(tekst: string): string[] {
  return tekst
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function rang(station: NsStation): number {
  const type = TYPEN.findIndex((begin) => station.stationType.startsWith(begin));
  return (station.land === 'NL' ? 0 : 100) + (type === -1 ? TYPEN.length : type);
}

/** Zo zoeken bezoekers uit het buitenland. */
const VERTALING: [RegExp, string][] = [
  [/\bthe hague\b/g, 'den haag'],
  [/\bcentral\b/g, 'centraal'],
  [/\bcologne\b/g, 'koln'],
  [/\bbrussels\b/g, 'brussel'],
  [/\bantwerp\b/g, 'antwerpen'],
];
/** Zegt niets over welk station iemand zoekt. */
const OVERBODIG = new Set(['station', 'train', 'trein', 'treinstation']);

function zoekwoorden(tekst: string): string[] {
  const vertaald = VERTALING.reduce((zin, [engels, nederlands]) => zin.replace(engels, nederlands), woorden(tekst).join(' '));
  return vertaald.split(' ').filter((woord) => woord && !OVERBODIG.has(woord));
}

/** Vindt stations waarbij elk getypt woord het begin is van een woord in de naam of een synoniem. */
export function zoekStations(stations: NsStation[], tekst: string): Halte[] {
  const gezocht = zoekwoorden(tekst);
  if (gezocht.length === 0) return [];

  return stations
    .filter((station) => {
      const beschikbaar = woorden([station.namen.lang, station.namen.middel, ...station.synoniemen].join(' '));
      return gezocht.every((deel) => beschikbaar.some((woord) => woord.startsWith(deel)));
    })
    .sort((a, b) => rang(a) - rang(b) || a.namen.lang.localeCompare(b.namen.lang, 'nl'))
    .slice(0, MAX_RESULTATEN)
    .map((station) => ({
      id: station.code,
      naam: station.namen.lang,
      toelichting: station.land === 'NL' ? null : (LANDEN[station.land] ?? 'Buitenland'),
      soorten: ['trein'],
    }));
}
