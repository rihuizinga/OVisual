import type { Grond, Grondlaag, Terreindeel, Wegdeel } from '../../src/lib/wegen/grond.ts';
import { metCache } from '../cache.ts';
import { opTijd } from '../opTijd.ts';
import { maakGrond } from './grond.ts';
import { haalObjecten, haalWegen, plekVan, TRAAG } from './plattegrond.ts';

const WACHT_MS = 25_000;
const DAG_MS = 24 * 60 * 60 * 1000;

/** Lagen van de kaart naast de wegen, en hoe ze bij ons heten. */
export const LAGEN: readonly [Grondlaag, string][] = [
  ['begroeid', 'begroeidterreindeel'],
  ['onbegroeid', 'onbegroeidterreindeel'],
  ['water', 'waterdeel'],
  ['oever', 'ondersteunendwaterdeel'],
  ['eiland', 'ondersteunendwegdeel'],
  ['pand', 'pand'],
  ['pand', 'overigbouwwerk'],
  ['muur', 'scheiding_vlak'],
];

/** `onbekend`: geen Nederlands station. `later`: de bron is traag, maar het ophalen loopt door voor de volgende vraag. */
type Antwoord<T> = T[] | 'onbekend' | 'later';

/** Alles in één keer: alleen dan sluiten wegdek en terrein precies op elkaar aan. */
const haalGrond = metCache(async (code) => {
  const plek = (await plekVan(code))!;
  const [weg, ...rest] = await Promise.all([haalWegen(code), ...LAGEN.map(([, collectie]) => haalObjecten(collectie, plek, TRAAG))]);
  const lagen: Partial<Record<Grondlaag, typeof weg>> = { weg };
  LAGEN.forEach(([laag], i) => (lagen[laag] = [...(lagen[laag] ?? []), ...rest[i]!]));
  return maakGrond(plek, lagen);
}, DAG_MS, 40);

async function haal<K extends keyof Grond>(code: string, deel: K): Promise<Grond[K] | 'onbekend' | 'later'> {
  // Eerst kijken of het station bestaat, anders vullen verzonnen namen de opslag.
  if (!(await plekVan(code))) return 'onbekend';
  return (await opTijd(haalGrond(code), WACHT_MS))?.[deel] ?? 'later';
}

/** Wegdek waar je mag fietsen of lopen. */
export const haalWegdelen = (code: string): Promise<Antwoord<Wegdeel>> => haal(code, 'wegdelen');

/** Groen, erf, water, gebouwen en de wegen die niet bij de wegdelen staan. */
export const haalTerrein = (code: string): Promise<Antwoord<Terreindeel>> => haal(code, 'terrein');
