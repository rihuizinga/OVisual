import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import type { Gebeurtenis } from '../typen.ts';
import type { Geheugen } from './geheugen.ts';
import { type Eigenaar, type Logregel, verwerkRegel } from './logregel.ts';
import { schoneTekst } from './schoon.ts';

export const HOOFDARCHITECT = 'Hoofdarchitect';
export const HULPJE = 'Hulpje';
const STUK = 8 * 1024 * 1024;
const BELANGRIJK = /"tool_use"|"tool_result"|"end_turn"/;

export interface AgentLog extends Eigenaar {
  bestand: string;
  klaar: boolean;
  werkboom?: string;
  tak?: string;
}

interface Meta {
  description?: string;
  finished?: boolean;
  worktreePath?: string;
  worktreeBranch?: string;
}

const leesMeta = (bestand: string): Meta => {
  try {
    return JSON.parse(readFileSync(bestand, 'utf8')) as Meta;
  } catch {
    return {};
  }
};

/** "Trein Agent: interieur" is de rol Trein met als taak het interieur. Een keurmeester houdt die titel in de rol. */
export function rolEnTaak(omschrijving: string): { rol: string; taak: string } {
  const delen = /^(.{2,24}?)[ -]?agent\s*:\s*(.+)$/i.exec(omschrijving) ?? /^(.{2,24}? keurmeester)\s*:\s*(.+)$/i.exec(omschrijving);
  return { rol: delen ? delen[1]!.trim() : HULPJE, taak: schoneTekst(delen?.[2] ?? omschrijving, 90) };
}

function agentsBij(sessie: string): AgentLog[] {
  const map = join(sessie, 'subagents');
  if (!existsSync(map)) return [];
  return readdirSync(map)
    .filter((naam) => /^agent-\w+\.jsonl$/.test(naam))
    .map((naam) => {
      const meta = leesMeta(join(map, naam.replace('.jsonl', '.meta.json')));
      const { rol, taak } = rolEnTaak(meta.description ?? 'Taak onbekend');
      return {
        bestand: join(map, naam),
        agent: basename(naam, '.jsonl').slice(6),
        rol,
        taak,
        klaar: meta.finished === true,
        werkboom: meta.worktreePath,
        tak: meta.worktreeBranch,
      };
    });
}

/** Zoekt het gesprek waarin aan dit project gewerkt wordt: het nieuwste met een agent in een eigen werkmap. */
export function vindLogboeken(
  projectmap: string,
  bron = process.env.HUISKAMER_LOGS ?? join(homedir(), '.claude', 'projects'),
): AgentLog[] {
  if (!existsSync(bron)) return [];
  const sessies = readdirSync(bron, { withFileTypes: true })
    .filter((map) => map.isDirectory())
    .flatMap((project) =>
      readdirSync(join(bron, project.name))
        .filter((naam) => naam.endsWith('.jsonl'))
        .map((naam) => join(bron, project.name, naam)),
    );
  const passend = sessies
    .map((bestand) => ({ bestand, agents: agentsBij(bestand.replace(/\.jsonl$/, '')), tijd: statSync(bestand).mtimeMs }))
    .filter(
      ({ bestand, agents }) =>
        agents.some(({ werkboom }) => werkboom?.startsWith(`${projectmap}/`)) ||
        bestand.includes(`/${projectmap.replace(/[^\w]/g, '-')}/`),
    )
    .sort((a, b) => b.tijd - a.tijd)[0];
  if (!passend) return [];
  const leider = { bestand: passend.bestand, agent: 'hoofd', rol: HOOFDARCHITECT, taak: 'Overzicht houden en samenvoegen', klaar: false };
  return [leider, ...passend.agents];
}

/** Tot waar elk logboek gelezen is, met de korte gebeurtenissen die daaruit kwamen. */
interface Bladwijzer {
  vorm: number;
  plek: [string, number][];
  bekend: Gebeurtenis[];
}
/** Verhoog dit als logregels anders begrepen worden; dan wordt alles opnieuw gelezen. */
const VORM = 2;
const LEEG: Bladwijzer = { vorm: VORM, plek: [], bekend: [] };

/** Leest alleen wat er sinds de vorige keer bij kwam. Een halve laatste regel blijft liggen tot hij af is. */
export function maakLezer(wortels: string[], geheugen?: Geheugen) {
  const eerder = geheugen?.lees<Bladwijzer>('bladwijzer', LEEG) ?? LEEG;
  const begin = eerder.vorm === VORM ? eerder : LEEG;
  const plek = new Map(begin.plek);
  const bekend = new Map(begin.bekend.map((gebeurtenis) => [gebeurtenis.id, gebeurtenis]));

  function leesBij(log: AgentLog): void {
    const grootte = statSync(log.bestand).size;
    let vanaf = plek.get(log.bestand) ?? 0;
    if (grootte < vanaf) vanaf = 0;
    if (grootte === vanaf) return;
    const pijp = openSync(log.bestand, 'r');
    let rest = Buffer.alloc(0);
    try {
      while (vanaf + rest.length < grootte) {
        const stuk = Buffer.alloc(Math.min(STUK, grootte - vanaf - rest.length));
        const gelezen = readSync(pijp, stuk, 0, stuk.length, vanaf + rest.length);
        if (gelezen === 0) break;
        const alles = Buffer.concat([rest, stuk.subarray(0, gelezen)]);
        const einde = alles.lastIndexOf(10) + 1;
        for (const regel of alles.subarray(0, einde).toString('utf8').split('\n')) verwerk(regel, log);
        vanaf += einde;
        rest = alles.subarray(einde);
      }
    } finally {
      closeSync(pijp);
    }
    plek.set(log.bestand, vanaf);
  }

  function verwerk(regel: string, { agent, rol, taak }: AgentLog): void {
    if (!BELANGRIJK.test(regel)) return;
    try {
      verwerkRegel(JSON.parse(regel) as Logregel, { agent, rol, taak }, wortels, bekend);
    } catch {
      // Geen geldige regel: dan weten we niets, dus tonen we niets.
    }
  }

  function lees(logs: AgentLog[]): Gebeurtenis[] {
    for (const log of logs) if (existsSync(log.bestand)) leesBij(log);
    return [...bekend.values()];
  }
  const bewaar = () => geheugen?.bewaar('bladwijzer', { vorm: VORM, plek: [...plek], bekend: [...bekend.values()] } satisfies Bladwijzer);
  return { lees, bewaar };
}
