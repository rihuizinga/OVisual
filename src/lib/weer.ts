import type { Coordinaat, Weer } from '../services/ov/types';

/** Puur, want zowel de server als de app zelf vraagt hiermee het weer op. */
const BRON = 'https://api.open-meteo.com/v1/forecast';
const VELDEN = 'temperature_2m,precipitation,cloud_cover,weather_code,wind_speed_10m';
const OUD_MS = 30 * 60 * 1000;
/** Vanaf zoveel millimeter per uur tonen we de zwaarste neerslag. */
const ZWAAR_MM = 5;

export interface OpenMeteo {
  current: {
    /** Moment van de meting, als "2026-12-26T12:15" in UTC. */
    time: string;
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

export function naarWeer({ current }: OpenMeteo): Weer & { gemeten: string } {
  const [, omschrijving, neerslag] = CODES.findLast(([code]) => current.weather_code >= code) ?? CODES[0]!;
  const perUur = (current.precipitation * 3600) / current.interval;
  return {
    gemeten: `${current.time}:00.000Z`,
    omschrijving,
    neerslag,
    sterkte: neerslag === 'geen' ? 0 : Math.min(1, Math.max(0.2, perUur / ZWAAR_MM)),
    temperatuur: Math.round(current.temperature_2m),
    bewolking: current.cloud_cover / 100,
    mist: omschrijving === 'mist',
    wind: current.wind_speed_10m / 3.6,
  };
}

/** Adres voor het weer op deze plek, op zo'n kilometer nauwkeurig. */
export function weeradres({ lat, lng }: Coordinaat): string {
  return `${BRON}?${new URLSearchParams({ latitude: lat.toFixed(2), longitude: lng.toFixed(2), current: VELDEN })}`;
}

/** Het moment van de meting als het weer niet meer van nu is; anders null. */
export const weerVanToen = ({ gemeten }: Weer, nu: number): string | null =>
  (gemeten && nu - Date.parse(gemeten) > OUD_MS ? gemeten : null);
