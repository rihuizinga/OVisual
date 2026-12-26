import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { prioSleutel } from '../logica/prio.ts';
import type { Verslag } from '../typen.ts';
import { heeftSleutel, vindGevoelig } from './schoon.ts';

const MAX_TEKENS = 400;
const VELDEN = ['doe', 'gelukt', 'lastig', 'nodig', 'straks'] as const;

/** Leest één regel. Klopt de vorm of de tijd niet, dan bestaat het verslag voor ons niet. */
export function leesVerslag(rol: string, regel: string, nu: number): Verslag | undefined {
  try {
    const ruw = JSON.parse(regel) as Record<string, unknown>;
    const moment = Date.parse(String(ruw.tijd));
    if (Number.isNaN(moment) || moment > nu + 60_000) return undefined;
    const tekst = (veld: string) => (typeof ruw[veld] === 'string' ? ruw[veld].replace(/\s+/g, ' ').trim().slice(0, MAX_TEKENS) : '');
    const [doe, gelukt, lastig, nodig, straks] = VELDEN.map(tekst) as [string, string, string, string, string];
    return doe || gelukt || lastig || nodig || straks
      ? {
          rol,
          tijd: new Date(moment).toISOString(),
          doe,
          gelukt,
          lastig,
          nodig,
          straks,
          ...(ruw.voor === 'eigenaar' && { voor: ruw.voor }),
        }
      : undefined;
  } catch {
    return undefined;
  }
}

const zonderTeken = (naam: string) => prioSleutel(naam).replaceAll('-', '');

/** Wat agents zelf vertellen, letterlijk. Het bestand heet naar de rol in kleine letters. */
export function leesVerslagen(hoofdmap: string, rollen: string[], nu = Date.now()): Verslag[] {
  const map = join(hoofdmap, '.huiskamer', 'verslag');
  if (!existsSync(map)) return [];
  return readdirSync(map)
    .filter((naam) => naam.endsWith('.jsonl'))
    .flatMap((naam) => {
      const klein = basename(naam, '.jsonl');
      const rol = rollen.find((bekend) => zonderTeken(bekend) === zonderTeken(klein)) ?? klein[0]!.toUpperCase() + klein.slice(1);
      return readFileSync(join(map, naam), 'utf8')
        .split('\n')
        .flatMap((regel) => leesVerslag(rol, regel, nu) ?? []);
    })
    .sort((a, b) => a.tijd.localeCompare(b.tijd));
}

const PAD = /(^|\s)[~.]{0,2}\/[\w.-]|[\w-]+\/[\w.-]+\/|[\w-]+\.(ts|tsx|js|json|css|md|env)\b/;

/** Mag deze tekst in een bestand dat gedeeld wordt? Bij twijfel niet. */
export const magGedeeld = (tekst: string) => !PAD.test(tekst) && !heeftSleutel(tekst) && vindGevoelig(tekst).length === 0;
export const isDeelbaar = ({ doe, gelukt, lastig, nodig, straks }: Verslag) => [doe, gelukt, lastig, nodig, straks].every(magGedeeld);
