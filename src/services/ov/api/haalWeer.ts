import { naarWeer, weeradres, type OpenMeteo } from '@/lib/weer';
import type { Coordinaat, Weer } from '../types';
import { haalJson } from './haalJson';

/**
 * Weer bij een station. Weet de server het niet, dan vraagt de app het zelf aan Open-Meteo:
 * die weigert soms het gedeelde adres van de server. We noemen alleen de plek van het station.
 */
export async function haalWeer(station: string, signal?: AbortSignal): Promise<Weer | null> {
  const vanServer = await haalJson<Weer | null>('weer', { station }, signal).catch(() => null);
  if (vanServer) return vanServer;
  const plek = await haalJson<Coordinaat | null>('plek', { station }, signal);
  if (!plek) return null;
  const antwoord = await fetch(weeradres(plek), { signal, referrerPolicy: 'no-referrer' });
  if (!antwoord.ok) throw new Error(`Weer gaf status ${antwoord.status}`);
  return naarWeer((await antwoord.json()) as OpenMeteo);
}
