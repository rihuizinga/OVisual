import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { prioSleutel } from '../logica/prio.ts';
import type { Prio, Priotaak } from '../typen.ts';

const MAX_TAKEN = 60;
const STANDEN = ['open', 'bezig', 'klaar'];

function leesTaak(waarde: unknown): Priotaak[] {
  const { id, tekst, stand } = (waarde ?? {}) as Record<string, unknown>;
  if (typeof id !== 'string' || !/^[\w-]{1,80}$/.test(id) || typeof tekst !== 'string' || !tekst.trim()) return [];
  return STANDEN.includes(String(stand))
    ? [{ id, tekst: tekst.replace(/\s+/g, ' ').trim().slice(0, 200), stand: stand as Priotaak['stand'] }]
    : [];
}

/** De lijstjes die agents zelf bijhouden. Een kapot bestand slaan we over; dan is er even geen lijstje. */
export function leesPrio(hoofdmap: string, rollen: string[]): Prio[] {
  const map = join(hoofdmap, '.huiskamer', 'prio');
  if (!existsSync(map)) return [];
  return readdirSync(map)
    .filter((naam) => /^[\w-]+\.json$/.test(naam))
    .flatMap((naam) => {
      const sleutel = basename(naam, '.json');
      const rol = rollen.find((bekend) => prioSleutel(bekend) === prioSleutel(sleutel)) ?? sleutel[0]!.toUpperCase() + sleutel.slice(1);
      try {
        const { taken } = JSON.parse(readFileSync(join(map, naam), 'utf8')) as { taken?: unknown };
        return Array.isArray(taken) ? [{ rol, taken: taken.slice(0, MAX_TAKEN).flatMap(leesTaak) }] : [];
      } catch {
        return [];
      }
    });
}
