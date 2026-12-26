import { metCache } from '../cache.ts';
import { maakDagbudget } from '../ns/dagbudget.ts';

/** Vrije planner voor al het openbaar vervoer: https://transitous.org/api/. Boven 720 reizen per dag eerst overleggen. */
const BASIS = 'https://api.transitous.org/api/';
const WACHTTIJD_MS = 20_000;
const BEWAAR_MS = 3 * 60_000;
/** Hun voorwaarde: vertel wie je bent en waar je te bereiken bent. */
const AFZENDER = 'OVisual/1.0 (+https://rihuizinga.github.io/OVisual/)';
const magNog = maakDagbudget(Number(process.env.TRANSITOUS_MAX_PER_DAG ?? 700));

const haal = metCache(async (pad) => {
  if (!magNog()) throw new Error('Dagbudget voor Transitous is op');
  const antwoord = await fetch(new URL(pad, BASIS), {
    headers: { 'User-Agent': AFZENDER },
    signal: AbortSignal.timeout(WACHTTIJD_MS),
  });
  if (!antwoord.ok) throw new Error(`Transitous antwoordde met status ${antwoord.status}`);
  return antwoord.json() as Promise<unknown>;
}, BEWAAR_MS);

export async function haalTransitous<T>(pad: string, parameters: Record<string, string | undefined>): Promise<T> {
  const gevuld = Object.entries(parameters).filter((paar): paar is [string, string] => paar[1] !== undefined);
  return (await haal(`${pad}?${new URLSearchParams(gevuld)}`)) as T;
}
