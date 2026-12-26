import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Eigenaarswens, Overzicht, Wensenlijst, Wensstand } from '../typen.ts';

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

const STANDEN: Record<Wensstand, 1> = { gepland: 1, bezig: 1, getest: 1, samenvoegen: 1, online: 1 };
export const MAX_WENSEN = 60;

function leesWens(waarde: unknown): Eigenaarswens[] {
  const { id, tekst, stand, rollen, uitleg } = (waarde ?? {}) as Record<string, unknown>;
  const goed = typeof id === 'string' && /^[\w-]{1,80}$/.test(id) && typeof tekst === 'string' && tekst.trim() !== '';
  if (!goed || !Object.hasOwn(STANDEN, String(stand)) || !Array.isArray(rollen)) return [];
  return [
    {
      ...{ id, tekst: tekst.trim().slice(0, 200), stand: stand as Wensstand },
      rollen: rollen.filter((rol): rol is string => typeof rol === 'string' && rol.length <= 60).slice(0, 6),
      ...(typeof uitleg === 'string' && uitleg.trim() && { uitleg: uitleg.trim().slice(0, 300) }),
    },
  ];
}

/** Leest wat de eigenaar vroeg. Een regel die niet klopt valt weg; er wordt nooit een stand bij bedacht. */
export function leesWensen(hoofdmap: string): Wensenlijst | undefined {
  const bestand = join(hoofdmap, '.huiskamer', 'wensen.json');
  try {
    const { wensen } = JSON.parse(readFileSync(bestand, 'utf8')) as { wensen?: unknown };
    if (!Array.isArray(wensen)) return undefined;
    return { tijd: statSync(bestand).mtime.toISOString(), wensen: wensen.slice(0, MAX_WENSEN).flatMap(leesWens) };
  } catch {
    return undefined;
  }
}
