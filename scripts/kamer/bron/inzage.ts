import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Stand } from '../typen.ts';
import { git, HOOFDTAK, regelsVan } from './git.ts';
import type { AgentLog } from './logboeken.ts';
import { TEKST } from './werkmap.ts';

const NOOIT = /(^|\/)\.(env|git|huiskamer|claude)|\.(pem|key)$/i;
const MAX_TEKENS = 400_000;

export interface Inzage {
  bron: (pad: string, agent?: string) => string | undefined;
  verschil: (pad: string, agent?: string) => string | undefined;
}

/** Leest alleen bestanden die in git staan of die een agent aantoonbaar veranderde. Sleutels nooit. */
export function maakInzage(project: string, meetmap: string, stand: () => Stand, logs: () => AgentLog[]): Inzage {
  const wijziging = (pad: string, agent: string) =>
    stand()
      .taken.find(({ id }) => id === agent)
      ?.wijzigingen.find((w) => w.pad === pad);

  /** Volgt ook snelkoppelingen: wijst een bestand buiten de map, dan krijg je het niet. */
  function veiligLezen(wortel: string, pad: string): string | undefined {
    try {
      const echt = realpathSync(join(wortel, pad));
      return echt.startsWith(`${realpathSync(wortel)}/`) ? readFileSync(echt, 'utf8').slice(0, MAX_TEKENS) : undefined;
    } catch {
      return undefined;
    }
  }

  function bron(pad: string, agent?: string): string | undefined {
    if (NOOIT.test(pad) || !TEKST.test(pad)) return undefined;
    if (agent) {
      const wortel = logs().find((log) => log.agent === agent)?.werkboom;
      return wortel && wijziging(pad, agent) ? veiligLezen(wortel, pad) : undefined;
    }
    return regelsVan(git(project, 'ls-files')).includes(pad) ? veiligLezen(meetmap, pad) : undefined;
  }

  /** Vergelijkt met het punt waar de tak begon. Draait git alleen op twee losse kopieën. */
  function verschil(pad: string, agent?: string): string | undefined {
    if (NOOIT.test(pad) || !TEKST.test(pad)) return undefined;
    if (!agent)
      return bron(pad) === undefined ? undefined : git(project, 'log', '-1', '-p', '--format=', HOOFDTAK, '--', pad).slice(0, MAX_TEKENS);
    const soort = wijziging(pad, agent)?.soort;
    const tak = logs().find((log) => log.agent === agent)?.tak;
    if (!soort || !tak) return undefined;
    const map = mkdtempSync(join(tmpdir(), 'huiskamer-'));
    try {
      const basis = git(project, 'merge-base', HOOFDTAK, tak).trim();
      writeFileSync(join(map, 'oud'), soort === 'nieuw' ? '' : git(project, 'show', `${basis}:${pad}`));
      writeFileSync(join(map, 'nieuw'), soort === 'verwijderd' ? '' : (bron(pad, agent) ?? ''));
      const regels = git(map, 'diff', '--no-index', '--no-color', 'oud', 'nieuw').split('\n');
      return regels
        .slice(
          Math.max(
            0,
            regels.findIndex((regel) => regel.startsWith('@@')),
          ),
        )
        .join('\n')
        .slice(0, MAX_TEKENS);
    } finally {
      rmSync(map, { recursive: true, force: true });
    }
  }
  return { bron, verschil };
}
