import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Overzicht } from '../typen.ts';

export const MAX_REGELS = 60;
export const MAX_REGEL = 400;

/** Leest het overzicht van de scrummaster. De tijd is die van het bestand zelf, dus altijd echt. */
export function leesOverzicht(hoofdmap: string): Overzicht | undefined {
  const bestand = join(hoofdmap, '.huiskamer', 'stand.md');
  if (!existsSync(bestand)) return undefined;
  const regels = readFileSync(bestand, 'utf8')
    .split('\n')
    .map((regel) =>
      regel
        .replace(/[*`_]{1,3}(?=\S)|(?<=\S)[*`_]{1,3}/g, '')
        .trim()
        .slice(0, MAX_REGEL),
    )
    .filter(Boolean)
    .slice(0, MAX_REGELS);
  return regels.length ? { tijd: statSync(bestand).mtime.toISOString(), regels } : undefined;
}
