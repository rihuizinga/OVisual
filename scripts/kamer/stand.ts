import { existsSync } from 'node:fs';
import { basename, join } from 'node:path/posix';
import { type Geheugen, maakGeheugen } from './bron/geheugen.ts';
import { type Commit, commits, git, HOOFDTAK, werkmappen } from './bron/git.ts';
import { type AgentLog, maakLezer, vindLogboeken } from './bron/logboeken.ts';
import { schoneTekst } from './bron/schoon.ts';
import { leesOverzicht, leesWensen } from './bron/overzicht.ts';
import { leesNakijkwerk } from './bron/nakijken.ts';
import { leesPrio, metWensen } from './bron/prio.ts';
import { leesTekens } from './bron/tekens/lees.ts';
import { leesVerhuisd } from './bron/verhuisd.ts';
import { leesVerslagen } from './bron/verslagen.ts';
import { maakTaken } from './bron/taken.ts';
import { meetComputer } from './computer.ts';
import { type Controleverslag, GEEN_CONTROLE } from './kwaliteit/controle.ts';
import { leesInhouden, maakMeter, type Meter, meetBotsingen, meetProject, meetWerkmap, soortBoek } from './kwaliteit/meet.ts';
import { werkBij } from './kwaliteit/register.ts';
import { nieuwelingen, taakUitVerslag } from './logica/elders.ts';
import { verdeel } from './laatjes.ts';
import { type Boek, type Eigenaarswens, type Gebeurtenis, ONBEKEND, type Stand, type Taak, type Vondst } from './typen.ts';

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

const MAX_ONTHOUDEN = 6000;

/** Bewaart wat uit bestanden en takken bleek, want dat is later niet meer terug te vinden. */
function onthoud(geheugen: Geheugen, extra: Gebeurtenis[]): Gebeurtenis[] {
  const eerder = geheugen.lees<Gebeurtenis[]>('gebeurtenissen', []);
  const alles = new Map([...eerder, ...extra].map((gebeurtenis) => [gebeurtenis.id, gebeurtenis]));
  if (alles.size > eerder.length) geheugen.bewaar('gebeurtenissen', [...alles.values()].slice(-MAX_ONTHOUDEN));
  return [...alles.values()];
}

/**
 * Meet het werk van elke agent in diens eigen werkmap. Van wie verhuisd is, staat hier alleen nog een oude map;
 * die zegt niets over het werk van nu en hoort dus niet in `taken`.
 */
async function meetAgents(taken: Taak[], logs: AgentLog[], meetmap: string, meter: Meter, bekend: Set<string>) {
  const vondsten: Vondst[] = [];
  const gemeten = new Set<string>();
  for (const taak of taken) {
    const wortel = logs.find(({ agent }) => agent === taak.id)?.werkboom;
    if (!wortel || !existsSync(wortel) || wortel === meetmap || taak.samengevoegd) continue;
    gemeten.add(taak.id);
    vondsten.push(...(await meetWerkmap(taak, wortel, meter, bekend)));
  }
  return { vondsten, gemeten };
}

interface Grenzen {
  /** Zoveel meettijd per ronde. */
  budget?: number;
  /** Hoelang we kijken wie er rekent; zonder opgave de gewone tijd. */
  meetduur?: number;
}

const rollenVan = (taken: Taak[]) => [...new Set(taken.map(({ rol }) => rol))];

/** Nieuwe agents, met de tijd waarop hun naam hier voor het eerst gelezen is. */
function welkom(geheugen: Geheugen, wensen: Eigenaarswens[], rollen: string[], nu: string): Taak[] {
  const gezien = geheugen.lees<Record<string, string>>('nieuw', {});
  const aantal = Object.keys(gezien).length;
  const nieuw = nieuwelingen(wensen, new Set(rollen), gezien, nu);
  if (Object.keys(gezien).length > aantal) geheugen.bewaar('nieuw', gezien);
  return nieuw;
}

/** Wie op een eigen computer werkt, en welke taken nog wel hier staan. */
function wieWaar(hoofdmap: string, taken: Taak[]) {
  const eigen = leesVerhuisd(hoofdmap, rollenVan(taken));
  const elders = new Set(eigen.map(({ rol }) => rol));
  return { eigen, elders, hier: taken.filter(({ rol }) => !elders.has(rol)) };
}

/** Een controle van een oudere versie zegt niets over de hoofdversie van nu, en telt dus niet mee. */
function verseControle(geheugen: Geheugen, meetmap: string): Controleverslag {
  const bewaard = geheugen.lees('controle', GEEN_CONTROLE);
  return bewaard.controle?.versie === git(meetmap, 'rev-parse', '--short', 'HEAD').trim() ? bewaard : GEEN_CONTROLE;
}

/** Verzamelt steeds opnieuw de echte stand: logboeken, git, werkmappen en metingen. */
export function maakVerzamelaar(
  project: string,
  bron = process.env.HUISKAMER_LOGS,
  meten = process.env.HUISKAMER_MAP,
  max: Grenzen = {},
) {
  const geheugen = maakGeheugen(project);
  const hoofdmap = werkmappen(project)[0]?.pad ?? project;
  /** Hier staat de hoofdversie, met werk van de hoofdarchitect dat nog niet bewaard is. */
  const meetmap = meten ?? hoofdmap;
  const wortels = [project, hoofdmap];
  const lezer = maakLezer(wortels, geheugen);
  const meter = maakMeter(project, geheugen, max.budget);
  let logs: AgentLog[] = [];

  async function verzamel(soort: Stand['bron'] = 'live'): Promise<Stand> {
    const computer = meetComputer(join(geheugen.map, 'computer.json'), max.meetduur);
    logs = vindLogboeken(hoofdmap, bron).map((log) => (log.agent === 'hoofd' ? { ...log, werkboom: hoofdmap, tak: HOOFDTAK } : log));
    for (const { werkboom } of logs) if (werkboom && !wortels.includes(werkboom)) wortels.push(werkboom);
    const uitLogs = lezer.lees(logs);
    const { taken, extra } = maakTaken(project, logs, uitLogs, geheugen);
    const geschiedenis = commits(project, HOOFDTAK);
    meter.begin();
    const inhouden = leesInhouden(meetmap);
    const { vondsten, graaf } = await meetProject(inhouden, meter);
    const { eigen, elders, hier } = wieWaar(hoofdmap, taken);
    const bijAgents = await meetAgents(hier, logs, meetmap, meter, new Set(vondsten.map(({ id }) => id)));
    const { controle, vondsten: gecontroleerd } = verseControle(geheugen, meetmap);
    const nu = new Date().toISOString();
    const verslagen = leesVerslagen(hoofdmap, rollenVan(taken));
    const zonderLogboek = [...Map.groupBy(verslagen, ({ rol }) => rol)].filter(([rol]) => !taken.some((taak) => taak.rol === rol));
    taken.push(...zonderLogboek.map(([rol, eigen]) => taakUitVerslag(rol, eigen)));
    const wensen = leesWensen(hoofdmap);
    taken.push(...welkom(geheugen, wensen?.wensen ?? [], rollenVan(taken), nu));
    const alles = [...vondsten, ...bijAgents.vondsten, ...meetBotsingen(taken, elders), ...gecontroleerd];
    // De eigen tak van een agent komt als laatste: die weet wie een commit maakte.
    const gebeurtenissen = [...uitHoofdversie(geschiedenis), ...uitLogs, ...onthoud(geheugen, extra)];
    return {
      gemaakt: nu,
      bron: soort,
      versie: git(project, 'rev-parse', '--short', HOOFDTAK).trim(),
      gebeurtenissen: [...new Map(gebeurtenissen.map((g) => [g.id, g])).values()].sort((a, b) => a.tijd.localeCompare(b.tijd)),
      taken,
      verslagen,
      computer: await computer,
      eigen,
      nagekeken: leesNakijkwerk(project),
      ...leesTekens(hoofdmap, rollenVan(taken), Date.parse(nu)),
      prio: metWensen(leesPrio(hoofdmap, rollenVan(taken)), rollenVan(taken), wensen?.wensen ?? []),
      overzicht: leesOverzicht(hoofdmap),
      wensen,
      laatjes: verdeel(maakBoeken(inhouden, graaf, geschiedenis)),
      controle,
      ...werkBij(project, meetmap, alles, controle, geheugen, { ...bijAgents, overgeslagen: meter.overgeslagen }, nu),
    };
  }
  /** Voor wie steeds opnieuw start, zoals `live.ts`: dan hoeft de volgende keer alleen het nieuwe. */
  function onthoudWerk(): void {
    lezer.bewaar();
    meter.bewaar();
  }
  return { verzamel, nogTeMeten: () => meter.overgeslagen.size, onthoud: onthoudWerk, geheugen, meetmap, logs: () => logs };
}
