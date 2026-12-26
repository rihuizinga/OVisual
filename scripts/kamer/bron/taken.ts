import { STIL_NA } from '../logica/status.ts';
import type { Gebeurtenis, Taak } from '../typen.ts';
import type { Geheugen } from './geheugen.ts';
import { git, HOOFDTAK, regelsVan } from './git.ts';
import type { AgentLog } from './logboeken.ts';
import { schoneTekst } from './schoon.ts';
import { vergelijkWerkmap, type Werk } from './werkmap.ts';

type Takken = Record<string, { hoofd: string; commits: number }>;

const LEEG: Werk = { wijzigingen: [], commits: [], basis: '' };

/** Staat al het bewaarde werk van een tak in de hoofdversie? */
function isSamengevoegd(project: string, agent: string, tak: string, eigen: number, takken: Takken): boolean | null {
  const hoofd = git(project, 'rev-parse', '--verify', '--quiet', tak).trim();
  if (hoofd && eigen > 0) takken[agent] = { hoofd, commits: eigen };
  const bekend = takken[agent];
  if (!bekend || !git(project, 'cat-file', '-t', bekend.hoofd)) return null;
  return !regelsVan(git(project, 'cherry', HOOFDTAK, bekend.hoofd)).some((regel) => regel.startsWith('+'));
}

function gebeurtenissenVan(werk: Werk, { agent, rol, taak }: AgentLog): Gebeurtenis[] {
  const wie = { agent, rol, taak, status: 'gelukt' } as const;
  const woord = { nieuw: 'Nieuw bestand', gewijzigd: 'Bestand gewijzigd', verwijderd: 'Bestand weggehaald' };
  return [
    ...werk.wijzigingen.map(({ pad, soort, tijd }) => ({
      ...wie,
      id: `bestand:${agent}:${pad}:${tijd}`,
      tijd,
      soort: 'bestand' as const,
      bestanden: [pad],
      omschrijving: `${woord[soort]}: ${pad}`,
    })),
    ...werk.commits.map(({ hash, tijd, onderwerp, bestanden }) => ({
      ...wie,
      id: `commit:${hash}`,
      tijd,
      soort: 'commit' as const,
      bestanden: bestanden.slice(0, 12),
      git: hash,
      omschrijving: `Werk bewaard: ${schoneTekst(onderwerp, 100)}`,
    })),
  ];
}

/** Wie na het inleveren van het verslag weer iets doet, is opnieuw begonnen en dus niet klaar. */
function isKlaar({ klaar }: AgentLog, eigen: Gebeurtenis[]): boolean {
  const { soort, tijd } = eigen.reduce((a, b) => (a.tijd > b.tijd ? a : b));
  return soort === 'klaar' || (klaar && (soort === 'beurt-om' || Date.now() - Date.parse(tijd) > STIL_NA));
}

/** Per agent de taak met wat er aantoonbaar gebeurd is, plus de gebeurtenissen die uit git en bestanden blijken. */
export function maakTaken(project: string, logs: AgentLog[], uitLogs: Gebeurtenis[], geheugen: Geheugen) {
  const takken = geheugen.lees<Takken>('takken', {});
  const voor = JSON.stringify(takken);
  const perAgent = Map.groupBy(uitLogs, ({ agent }) => agent);
  const extra: Gebeurtenis[] = [];
  const taken: Taak[] = [];
  for (const log of logs) {
    const eigen = perAgent.get(log.agent) ?? [];
    if (eigen.length === 0) continue;
    const tijden = eigen.map(({ tijd }) => tijd).sort();
    const werk = log.werkboom && log.tak ? vergelijkWerkmap(project, log.werkboom, log.tak) : LEEG;
    extra.push(...gebeurtenissenVan(werk, log));
    taken.push({
      id: log.agent,
      rol: log.rol,
      omschrijving: log.taak,
      begonnen: tijden[0]!,
      laatsteTeken: tijden.at(-1)!,
      klaar: isKlaar(log, eigen),
      samengevoegd: log.tak && log.agent !== 'hoofd' ? isSamengevoegd(project, log.agent, log.tak, werk.commits.length, takken) : null,
      eigenCommits: werk.commits.length || (takken[log.agent]?.commits ?? 0),
      wijzigingen: werk.wijzigingen,
    });
  }
  if (JSON.stringify(takken) !== voor) geheugen.bewaar('takken', takken);
  return { taken, extra };
}
