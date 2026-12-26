import { basename } from 'node:path/posix';
import { maakGeheugen } from './bron/geheugen.ts';
import { type Commit, commits, git, HOOFDTAK, werkmappen } from './bron/git.ts';
import { maakLezer, vindLogboeken } from './bron/logboeken.ts';
import { schoneTekst } from './bron/schoon.ts';
import { maakTaken } from './bron/taken.ts';
import { GEEN_CONTROLE } from './kwaliteit/controle.ts';
import { leesInhouden, maakMeter, meetBotsingen, meetProject, meetWerkmap, soortBoek } from './kwaliteit/meet.ts';
import { werkBij } from './kwaliteit/register.ts';
import { verdeel } from './laatjes.ts';
import { type Boek, type Gebeurtenis, ONBEKEND, type Stand } from './typen.ts';

function maakBoeken(inhouden: Map<string, string>, graaf: Map<string, string[]>, geschiedenis: Commit[]): Boek[] {
  const perBestand = new Map<string, Commit[]>();
  for (const commit of geschiedenis) for (const pad of commit.bestanden) perBestand.set(pad, [...(perBestand.get(pad) ?? []), commit]);
  const gebruiktDoor = new Map<string, string[]>();
  for (const [van, doelen] of graaf) for (const doel of doelen) gebruiktDoor.set(doel, [...(gebruiktDoor.get(doel) ?? []), van]);
  return [...inhouden].map(([pad, inhoud]) => {
    const eigen = perBestand.get(pad) ?? [];
    const toets = pad.replace(/\.tsx?$/, (einde) => `.test${einde}`);
    const [laatste] = eigen;
    return {
      pad,
      soort: soortBoek(pad),
      regels: inhoud.trimEnd().split('\n').length,
      commits: eigen.length,
      ...(laatste && { commit: { hash: laatste.hash, tijd: laatste.tijd, onderwerp: schoneTekst(laatste.onderwerp, 100) } }),
      importeert: graaf.get(pad) ?? [],
      gebruiktDoor: gebruiktDoor.get(pad) ?? [],
      ...(toets !== pad && inhouden.has(toets) && { toets: basename(toets) }),
    };
  });
}

/** Commits in de hoofdversie. Wie ze maakte, is niet uit git te halen; dat zeggen we dan ook niet. */
const uitHoofdversie = (geschiedenis: Commit[]): Gebeurtenis[] =>
  geschiedenis.map(({ hash, tijd, onderwerp, bestanden }) => ({
    id: `commit:${hash}`,
    tijd,
    agent: ONBEKEND,
    rol: ONBEKEND,
    taak: ONBEKEND,
    soort: 'commit',
    bestanden: bestanden.slice(0, 12),
    status: 'gelukt',
    git: hash,
    omschrijving: `In de hoofdversie: ${schoneTekst(onderwerp, 100)}`,
  }));

/** Verzamelt steeds opnieuw de echte stand: logboeken, git, werkmappen en metingen. */
export function maakVerzamelaar(project: string) {
  const geheugen = maakGeheugen(project);
  const mappen = werkmappen(project).map(({ pad }) => pad);
  const hoofdmap = mappen[0] ?? project;
  const leesLogs = maakLezer([project, hoofdmap, ...mappen]);
  const meter = maakMeter(project);

  return async function verzamel(bron: Stand['bron'] = 'live'): Promise<Stand> {
    const logs = vindLogboeken(hoofdmap);
    const uitLogs = leesLogs(logs);
    const { taken, extra } = maakTaken(project, logs, uitLogs, geheugen);
    const geschiedenis = commits(project, HOOFDTAK);
    const inhouden = leesInhouden(project);
    const { vondsten, graaf } = await meetProject(inhouden, meter);
    const bekend = new Set(vondsten.map(({ id }) => id));
    for (const taak of taken) {
      const wortel = logs.find(({ agent }) => agent === taak.id)?.werkboom;
      // Meet deze kamer zichzelf in een eigen werkmap, dan is die map al gemeten.
      if (wortel && wortel !== project && !taak.samengevoegd) vondsten.push(...(await meetWerkmap(taak, wortel, meter, bekend)));
    }
    const { controle, vondsten: gecontroleerd } = geheugen.lees('controle', GEEN_CONTROLE);
    const uitslag = werkBij(project, [...vondsten, ...meetBotsingen(taken), ...gecontroleerd], controle, geheugen);
    const perId = new Map([...uitHoofdversie(geschiedenis), ...uitLogs, ...extra].map((gebeurtenis) => [gebeurtenis.id, gebeurtenis]));
    return {
      gemaakt: new Date().toISOString(),
      bron,
      versie: git(project, 'rev-parse', '--short', HOOFDTAK).trim(),
      gebeurtenissen: [...perId.values()].sort((a, b) => a.tijd.localeCompare(b.tijd)),
      taken,
      laatjes: verdeel(maakBoeken(inhouden, graaf, geschiedenis)),
      controle,
      ...uitslag,
    };
  };
}
