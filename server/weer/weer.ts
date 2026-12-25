import type { Weer } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalStations } from '../ns/stations.ts';

const BRON = 'https://api.open-meteo.com/v1/forecast';
const VELDEN = 'temperature_2m,precipitation,cloud_cover,weather_code,wind_speed_10m';
/** Vanaf zoveel millimeter per uur tonen we de zwaarste neerslag. */
const ZWAAR_MM = 5;

export interface OpenMeteo {
  current: {
    /** Lengte van de meting in seconden; neerslag is de som daarover. */
    interval: number;
    temperature_2m: number;
    precipitation: number;
    cloud_cover: number;
    weather_code: number;
    wind_speed_10m: number;
  };
}

/** WMO-weercodes: eerste code van elke groep, oplopend. */
const CODES: [number, string, Weer['neerslag']][] = [
  [0, 'helder', 'geen'], [1, 'licht bewolkt', 'geen'], [2, 'half bewolkt', 'geen'], [3, 'bewolkt', 'geen'], [45, 'mist', 'geen'],
  [51, 'motregen', 'regen'], [61, 'regen', 'regen'], [71, 'sneeuw', 'sneeuw'], [80, 'buien', 'regen'], [85, 'sneeuwbuien', 'sneeuw'],
  [95, 'onweer', 'regen'],
];

export function naarWeer({ current }: OpenMeteo): Weer {
  const [, omschrijving, neerslag] = CODES.findLast(([code]) => current.weather_code >= code) ?? CODES[0]!;
  const perUur = (current.precipitation * 3600) / current.interval;
  return {
    omschrijving,
    neerslag,
    sterkte: neerslag === 'geen' ? 0 : Math.min(1, Math.max(0.2, perUur / ZWAAR_MM)),
    temperatuur: Math.round(current.temperature_2m),
    bewolking: current.cloud_cover / 100,
    mist: omschrijving === 'mist',
    wind: current.wind_speed_10m / 3.6,
  };
}

/** Actueel weer bij een station. */
export const haalWeer = metCache(async (code): Promise<Weer | null> => {
  const station = (await haalStations()).find((kandidaat) => kandidaat.code === code);
  if (!station) return null;
  const vraag = new URLSearchParams({ latitude: station.lat.toFixed(2), longitude: station.lng.toFixed(2), current: VELDEN });
  const antwoord = await fetch(`${BRON}?${vraag}`, { signal: AbortSignal.timeout(8_000) });
  if (!antwoord.ok) throw new Error(`Weer gaf status ${antwoord.status}`);
  return naarWeer((await antwoord.json()) as OpenMeteo);
}, 10 * 60 * 1000);
