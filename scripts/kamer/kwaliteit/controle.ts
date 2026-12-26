import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Geheugen } from '../bron/geheugen.ts';
import { git, SCHOON } from '../bron/git.ts';
import { schoneTekst } from '../bron/schoon.ts';
import { type Controle, ONBEKEND, type Vondst } from '../typen.ts';
import { kenmerk } from './regels.ts';

const plek = { rol: ONBEKEND };

function draai(project: string, programma: string, ...opties: string[]): Promise<string> {
  return new Promise((klaar) => {
    // Het bouwen van de pagina zet NODE_ENV op productie; daarmee zouden goede tests mislukken.
    const env = { ...SCHOON, NODE_ENV: undefined };
    const proces = spawn(join(vindPakketten(project), '.bin', programma), opties, {
      cwd: project,
      env,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let uitvoer = '';
    proces.stdout.setEncoding('utf8').on('data', (deel: string) => (uitvoer += deel));
    proces.on('error', () => klaar(''));
    proces.on('close', () => klaar(uitvoer));
  });
}

/** In een werkmap van git staan de pakketten in de hoofdmap. */
const vindPakketten = (project: string) => join(project.replace(/\/\.claude\/worktrees\/[^/]+$/, ''), 'node_modules');

export function leesTypefouten(uitvoer: string): Vondst[] {
  return [...uitvoer.matchAll(/^(\S+?)\((\d+),\d+\): error (TS\d+): (.+)$/gm)].map(([, bestand, regel, code, zin]) => ({
    ...plek,
    id: `type:${bestand}:${code}:${kenmerk(zin!)}`,
    soort: 'type',
    ernst: 'kritiek',
    bestand: bestand!,
    regel: Number(regel),
    titel: `Typefout: ${schoneTekst(zin!, 110)}`,
    advies: 'Zolang dit fout is, kan de app niet gebouwd worden.',
  }));
}

interface Lintbestand {
  filePath: string;
  messages: { ruleId: string | null; message: string; line?: number }[];
}
/** Deze twee meten we zelf al; anders ligt hetzelfde probleem er dubbel. */
const AL_GEMETEN = new Set(['max-lines-per-function', 'max-len']);

export function leesLint(uitvoer: string, project: string): Vondst[] | null {
  try {
    return (JSON.parse(uitvoer) as Lintbestand[]).flatMap(({ filePath, messages }) =>
      messages
        .filter(({ ruleId }) => !AL_GEMETEN.has(ruleId ?? ''))
        .map(({ ruleId, message, line }) => {
          const bestand = relative(project, filePath);
          return {
            ...plek,
            id: `lint:${bestand}:${ruleId}:${kenmerk(message)}`,
            soort: 'lint' as const,
            ernst: 'waarschuwing' as const,
            bestand,
            regel: line,
            titel: schoneTekst(message, 120),
            advies: `Afspraak in de code: ${ruleId ?? 'leesbare code'}.`,
          };
        }),
    );
  } catch {
    return null;
  }
}

interface Toetsverslag {
  numPassedTests: number;
  numFailedTests: number;
  testResults: { name: string; status: string; assertionResults: { status: string; fullName: string }[] }[];
}

export function leesToetsen(verslag: Toetsverslag, project: string): Vondst[] {
  return verslag.testResults.flatMap(({ name, status, assertionResults }) => {
    const bestand = relative(project, name);
    const mis = assertionResults.filter((toets) => toets.status === 'failed').map(({ fullName }) => fullName);
    if (mis.length === 0 && status === 'failed') mis.push('Dit testbestand start niet');
    return mis.map((naam) => ({
      ...plek,
      id: `toets:${bestand}:${kenmerk(naam)}`,
      soort: 'toets' as const,
      ernst: 'functioneel' as const,
      bestand,
      titel: `Test mislukt: ${schoneTekst(naam, 110)}`,
      advies: 'Zoek uit of de app of de test niet klopt, en herstel dat.',
    }));
  });
}

export interface Controleverslag {
  controle: Controle | null;
  vondsten: Vondst[];
}
export const GEEN_CONTROLE: Controleverslag = { controle: null, vondsten: [] };

/** Draait types, lint en tests echt en bewaart de uitslag. Dezelfde onderdelen als `npm run check`. */
export async function draaiControle(project: string, geheugen: Geheugen, alleenToetsen = false): Promise<Controleverslag> {
  const vorige = geheugen.lees('controle', GEEN_CONTROLE);
  const versie = git(project, 'rev-parse', '--short', 'HEAD').trim();
  const uitslagBestand = join(geheugen.map, `toetsen.${process.pid}.json`);
  const toetsklus = draai(project, 'vitest', 'run', '--reporter=json', `--outputFile=${uitslagBestand}`);
  let types: Vondst[] | null = vorige.vondsten.filter(({ soort }) => soort === 'type');
  let lint: Vondst[] | null = vorige.vondsten.filter(({ soort }) => soort === 'lint');
  if (!alleenToetsen) {
    const instellingen = ['tsconfig.json', 'tsconfig.node.json', 'scripts/kamer/scherm/tsconfig.json'].filter((naam) =>
      existsSync(join(project, naam)),
    );
    const uitvoer = await Promise.all(instellingen.map((naam) => draai(project, 'tsc', '-p', naam, '--pretty', 'false')));
    types = leesTypefouten(uitvoer.join('\n'));
    lint = leesLint(await draai(project, 'eslint', '.', '--format', 'json'), project);
  }
  await toetsklus;
  let toetsen: Vondst[];
  let telling: Controle['toetsen'] = null;
  try {
    const verslag = JSON.parse(readFileSync(uitslagBestand, 'utf8')) as Toetsverslag;
    toetsen = leesToetsen(verslag, project);
    telling = { geslaagd: verslag.numPassedTests, mislukt: Math.max(verslag.numFailedTests, toetsen.length) };
  } catch {
    toetsen = vorige.vondsten.filter(({ soort }) => soort === 'toets');
  }
  rmSync(uitslagBestand, { force: true });
  const oud = vorige.controle;
  const verslag: Controleverslag = {
    controle: {
      tijd: new Date().toISOString(),
      versie,
      toetsen: telling,
      typefouten: alleenToetsen ? (oud?.typefouten ?? null) : types.length,
      lintfouten: alleenToetsen ? (oud?.lintfouten ?? null) : (lint?.length ?? null),
    },
    vondsten: [...types, ...(lint ?? []), ...toetsen],
  };
  geheugen.bewaar('controle', verslag);
  return verslag;
}
