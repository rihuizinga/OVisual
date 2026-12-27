import { execFileSync } from 'node:child_process';
import type { Hoofdcontrole } from '../../typen.ts';
import { git, HOOFDTAK } from '../git.ts';

/** Een uitslag die zo lang niet opnieuw is opgehaald, geldt niet als de stand van nu. */
const VERS = 30 * 60_000;

export interface Githubtekens {
  gelezen: string;
  /** Laatste keer dat een rol werk naar de eigen tak stuurde, op de naam van de tak. */
  duwen: Record<string, string>;
  /** `null`: van de hoofdversie van nu is geen uitslag. */
  controle: Hoofdcontrole | null;
}
export const GEEN_GITHUB: Githubtekens = { gelezen: '', duwen: {}, controle: null };

export interface Duw {
  ref: string;
  timestamp: string;
  activity_type: string;
}
export interface Loop {
  name: string;
  status: string;
  conclusion: string | null;
  updated_at: string;
}

const isTijd = (tijd: unknown): tijd is string => typeof tijd === 'string' && !Number.isNaN(Date.parse(tijd));

/** Alleen de eigen takken van een rol tellen: `bouw/bus` en `beeld/bus`. Een tak weghalen is geen teken van werk. */
export function leesDuwen(lijst: Duw[], eerder: Record<string, string> = {}): Record<string, string> {
  const duwen = { ...eerder };
  for (const { ref, timestamp, activity_type: soort } of lijst) {
    const sleutel = /^refs\/heads\/(?:bouw|beeld)\/([a-z0-9][a-z0-9-]{0,30})$/.exec(ref)?.[1];
    if (!sleutel || soort === 'branch_deletion' || !isTijd(timestamp)) continue;
    const tijd = new Date(timestamp).toISOString();
    if (tijd > (duwen[sleutel] ?? '')) duwen[sleutel] = tijd;
  }
  return duwen;
}

/**
 * De uitslag van precies deze versie. Eén goede controle is genoeg, zoals ook de website zelf doet. De website komt
 * alleen online na een goede controle; mislukt die, dan zegt dat nog niets over de tests.
 */
export function leesUitslag(versie: string, lopen: Loop[]): Hoofdcontrole | null {
  const opTijd = lopen.filter(({ updated_at: tijd }) => isTijd(tijd)).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const controles = opTijd.filter(({ name }) => name === 'Controle');
  const gevonden = (uitslag: Hoofdcontrole['uitslag'], loop: Loop | undefined): Hoofdcontrole | undefined =>
    loop && { versie: versie.slice(0, 8), tijd: new Date(loop.updated_at).toISOString(), uitslag };
  return (
    gevonden(
      'goed',
      controles.find(({ conclusion }) => conclusion === 'success'),
    ) ??
    gevonden(
      'goed',
      opTijd.find(({ conclusion }) => conclusion === 'success'),
    ) ??
    gevonden(
      'fout',
      controles.find(({ conclusion }) => conclusion === 'failure'),
    ) ??
    gevonden(
      'loopt',
      opTijd.find(({ status }) => status !== 'completed'),
    ) ??
    null
  );
}

/** De uitslag, zolang die pas nog is opgehaald. */
export const verseUitslag = ({ gelezen, controle }: Githubtekens, nu: number): Hoofdcontrole | null =>
  nu - Date.parse(gelezen) < VERS ? controle : null;

/** Vraagt GitHub alleen om te lezen. Lukt een vraag niet, dan is er een fout en blijft het vorige bestand staan. */
export function vraagGithub(project: string, eerder: Githubtekens): Githubtekens {
  const plek = /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(git(project, 'remote', 'get-url', 'origin').trim())?.[1];
  if (!plek) throw new Error('Dit project staat niet op GitHub.');
  const vraag = <T>(pad: string) =>
    JSON.parse(
      execFileSync('gh', ['api', `repos/${plek}/${pad}`], {
        encoding: 'utf8',
        timeout: 20_000,
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
      }),
    ) as T;
  const { sha } = vraag<{ sha: string }>(`commits/${HOOFDTAK}`);
  const { workflow_runs: lopen } = vraag<{ workflow_runs: Loop[] }>(`actions/runs?head_sha=${sha}&per_page=50`);
  return {
    duwen: leesDuwen(vraag<Duw[]>('activity?per_page=100'), eerder.duwen),
    controle: leesUitslag(sha, lopen),
    gelezen: new Date().toISOString(),
  };
}
