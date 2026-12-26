import type { Terreindeel, Wegdeel } from '../../src/lib/wegen/grond.ts';
import type { Coordinaat } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { opTijd } from '../opTijd.ts';
import { maakTerreindelen, maakWegdelen } from './grond.ts';
import { haalObjecten, haalWegen, plekVan, TRAAG } from './plattegrond.ts';

const WACHT_MS = 25_000;
const DAG_MS = 24 * 60 * 60 * 1000;

/** `onbekend`: geen Nederlands station. `later`: de bron is traag, maar het ophalen loopt door voor de volgende vraag. */
type Antwoord<T> = T[] | 'onbekend' | 'later';

function perStation<T>(maak: (code: string, plek: Coordinaat) => Promise<T[]>): (code: string) => Promise<Antwoord<T>> {
  const haal = metCache(async (code) => maak(code, (await plekVan(code))!), DAG_MS, 40);
  // Eerst kijken of het station bestaat, anders vullen verzonnen namen de opslag.
  return async (code) => ((await plekVan(code)) ? ((await opTijd(haal(code), WACHT_MS)) ?? 'later') : 'onbekend');
}

/** Wegdek waar je mag fietsen of lopen, uit hetzelfde antwoord als de plattegrond. */
export const haalWegdelen = perStation<Wegdeel>(async (code, plek) => maakWegdelen(plek, await haalWegen(code)));

/** Groen, erf en de wegen die niet bij de wegdelen staan. */
export const haalTerrein = perStation<Terreindeel>(async (code, plek) => {
  const [begroeid, onbegroeid, weg] = await Promise.all([
    haalObjecten('begroeidterreindeel', plek, TRAAG),
    haalObjecten('onbegroeidterreindeel', plek, TRAAG),
    haalWegen(code),
  ]);
  return maakTerreindelen(plek, { begroeid, onbegroeid, weg });
});
