import type { Buitenspullen, Spulsoort } from '../../src/lib/3d/omgeving/spullen/typen.ts';
import { metCache } from '../cache.ts';
import { opTijd } from '../opTijd.ts';
import { omDeBeurt } from './omDeBeurt.ts';
import { haalObjecten, plekVan, TRAAG } from './plattegrond.ts';

const WACHT_MS = 25_000;
const DAG_MS = 24 * 60 * 60 * 1000;

/** Per laag van de kaart: wat we eruit halen, en hoe het bij ons heet. De rest tekenen we niet. */
export const LAGEN: Record<string, Record<string, Spulsoort>> = {
  vegetatieobject_punt: { boom: 'boom' },
  paal: { lichtmast: 'lantaarn', afsluitpaal: 'paaltje', poller: 'paaltje' },
  straatmeubilair: { bank: 'bank', fietsenrek: 'fietsenrek', brievenbus: 'brievenbus' },
  bak: { afvalbak: 'afvalbak', bloembak: 'bloembak', 'afval apart plaats': 'container' },
  put: { 'kolk': 'kolk', 'inspectie- / rioolput': 'putdeksel', 'brandkraan / -put': 'putdeksel' },
};

export interface Puntobject {
  geometry: { type: string; coordinates: unknown };
  properties: { plus_type?: string | null; relatieve_hoogteligging: number };
}

const rond = (graden: number) => Number(graden.toFixed(6));

/** Alleen wat op straat staat: niet in een tunnel en niet op een viaduct. */
export function leesSpullen(laag: string, objecten: readonly Puntobject[], uit: Buitenspullen = {}): Buitenspullen {
  for (const { geometry, properties } of objecten) {
    const soort = LAGEN[laag]?.[properties.plus_type ?? ''];
    if (!soort || geometry.type !== 'Point' || properties.relatieve_hoogteligging !== 0) continue;
    const [lng, lat] = geometry.coordinates as [number, number];
    (uit[soort] ??= []).push([rond(lat), rond(lng)]);
  }
  return uit;
}

/** Bomen en bankjes zijn versiering: zij mogen de kaart van perrons en straten nooit ophouden bij de bron. */
const beurt = omDeBeurt(4);

const haalSpullen = metCache(async (code) => {
  const plek = (await plekVan(code))!;
  const haalLaag = async (laag: string) => [laag, await beurt(() => haalObjecten(laag, plek, TRAAG))] as const;
  const lagen = await Promise.all(Object.keys(LAGEN).map(haalLaag));
  return lagen.reduce<Buitenspullen>((uit, [laag, objecten]) => leesSpullen(laag, objecten, uit), {});
}, DAG_MS, 40);

/** `onbekend`: geen Nederlands station. `later`: de bron is stuk of traag en laadt door voor de volgende vraag. */
export async function haalBuitenspullen(code: string): Promise<Buitenspullen | 'onbekend' | 'later'> {
  // Eerst kijken of het station bestaat, anders vullen verzonnen namen de opslag.
  if (!(await plekVan(code))) return 'onbekend';
  return (await opTijd(haalSpullen(code), WACHT_MS)) ?? 'later';
}
