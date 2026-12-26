// Meet hoe vol deze computer is en waarmee: node scripts/kamer/computer.ts
// Toont alleen aantallen en vaste namen, nooit opdrachten, paden of namen van programma's.
import { existsSync, readdirSync, readFileSync, renameSync, statfsSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { setTimeout as wacht } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

export const SOORTEN = ['controles', "schermfoto's maken", 'app bouwen', 'looproutes doorrekenen', 'stemmen maken', 'overig'] as const;
export type Werksoort = (typeof SOORTEN)[number];

export interface Computer {
  tijd: string;
  kernen: number;
  /** Zoveel programma's wilden gemiddeld tegelijk rekenen, in de laatste minuut. */
  belasting: number;
  /** In bytes. */
  geheugen: { gebruikt: number; totaal: number };
  schijf: { gebruikt: number; totaal: number };
  /** Deel van alle rekenkracht, van 0 tot 1. Wat ontbreekt, was vrij. */
  soorten: { naam: Werksoort; deel: number }[];
  /** Zoveel controles wachten op hun beurt. */
  rij: number;
  /** Metingen van het laatste uur: tijd en belasting. */
  uur: [string, number][];
}

const SLOT = '/tmp/ovisual-check.lock';
const UUR = 60 * 60_000;
const MAX_PUNTEN = 60;
const MEETDUUR = 1200;

/** Onder welke vaste naam een programma valt. De opdracht zelf blijft hier en wordt nergens bewaard. */
export function werksoort(delen: string[]): Werksoort {
  const [programma = '', ...rest] = delen;
  const script = basename(rest.find((deel) => /\.[cm]?[jt]s$|\.py$/.test(deel)) ?? '');
  const regel = delen.join(' ');
  if (/\b(piper|tts)\b|\/stem(men)?\//i.test(regel)) return 'stemmen maken';
  if (/\b(vitest|eslint|tsc|check-bestandsgrootte)\b|suppress-warnings/.test(regel)) return 'controles';
  if (/chrom(e|ium)|headless.shell|playwright/i.test(regel)) return "schermfoto's maken";
  if (/^(nav|loop|looproute|route|pad)[\w-]*\./i.test(script)) return 'looproutes doorrekenen';
  return /\b(vite|esbuild|rolldown|rollup)\b/.test(`${basename(programma)} ${rest.join(' ')}`) ? 'app bouwen' : 'overig';
}

/** Haalt de gebruikte rekentijd uit `/proc/<nummer>/stat`. De naam ervoor kan haakjes en spaties bevatten. */
export function rekentijd(stat: string): number {
  const velden = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
  return Number(velden[11]) + Number(velden[12]);
}

/** Totale en ongebruikte rekentijd van alle kernen samen, uit `/proc/stat`. */
export function kerntijd(stat: string): { totaal: number; vrij: number } {
  const delen = stat.split('\n')[0]!.trim().split(/\s+/).slice(1, 9).map(Number);
  return {
    totaal: delen.reduce((a, b) => a + b, 0),
    vrij: delen[3]! + delen[4]!,
  };
}

/** Wie op het slot wacht, staat in `/proc/locks` met een pijl. */
export function telWachtrij(sloten: string, inode: number): number {
  const wachtend = sloten.split('\n').filter((regel) => regel.includes('->') && regel.includes(`:${inode} `));
  return new Set(wachtend.map((regel) => /(?:READ|WRITE)\s+(-?\d+)/.exec(regel)?.[1])).size;
}

function geheugenNu(): Computer['geheugen'] {
  const tekst = readFileSync('/proc/meminfo', 'utf8');
  const waarde = (naam: string) => Number(new RegExp(`^${naam}:\\s+(\\d+)`, 'm').exec(tekst)?.[1] ?? 0) * 1024;
  return {
    gebruikt: waarde('MemTotal') - waarde('MemAvailable'),
    totaal: waarde('MemTotal'),
  };
}

function schijfNu(): Computer['schijf'] {
  const { blocks, bavail, bfree, bsize } = statfsSync('/');
  // Zoals `df`: ruimte die het systeem voor zichzelf houdt, telt niet mee.
  return {
    gebruikt: (blocks - bfree) * bsize,
    totaal: (blocks - bfree + bavail) * bsize,
  };
}

/** Een programma kan net gestopt zijn; dan bestaat het gewoon niet meer. */
function leesProces(nummer: string, wat: string): string {
  try {
    return readFileSync(`/proc/${nummer}/${wat}`, 'utf8');
  } catch {
    return '';
  }
}

function rekentijden(): Map<string, number> {
  const nummers = readdirSync('/proc').filter((naam) => /^\d+$/.test(naam));
  return new Map(
    nummers.flatMap((nummer) => [leesProces(nummer, 'stat')].filter(Boolean).map((stat) => [nummer, rekentijd(stat)] as const)),
  );
}

/** Meet kort wie er rekent. Wat niet aan een programma toe te wijzen is, zoals iets dat net stopte, heet overig. */
async function verdeling(): Promise<Computer['soorten']> {
  const [eerst, alles] = [rekentijden(), kerntijd(readFileSync('/proc/stat', 'utf8'))];
  await wacht(MEETDUUR);
  const [daarna, nu] = [rekentijden(), kerntijd(readFileSync('/proc/stat', 'utf8'))];
  const totaal = Math.max(1, nu.totaal - alles.totaal);
  const bezig = Math.max(0, totaal - (nu.vrij - alles.vrij));
  const perSoort = new Map<Werksoort, number>();
  for (const [nummer, tijd] of daarna) {
    const verbruik = tijd - (eerst.get(nummer) ?? 0);
    if (verbruik <= 0 || (!eerst.has(nummer) && verbruik > totaal)) continue;
    const soort = werksoort(leesProces(nummer, 'cmdline').split('\0').filter(Boolean));
    perSoort.set(soort, (perSoort.get(soort) ?? 0) + verbruik);
  }
  const bekend = [...perSoort].filter(([soort]) => soort !== 'overig').reduce((som, [, tijd]) => som + tijd, 0);
  perSoort.set('overig', Math.max(0, bezig - bekend));
  return SOORTEN.map((naam) => ({
    naam,
    deel: Math.round((1000 * (perSoort.get(naam) ?? 0)) / totaal) / 1000,
  }))
    .filter(({ deel }) => deel > 0)
    .sort((a, b) => b.deel - a.deel);
}

/** Bewaart de metingen van het laatste uur, zodat het lijntje alleen echte metingen toont. */
export function voegMetingToe(bestand: string, punt: [string, number]): [string, number][] {
  let eerder: [string, number][] = [];
  try {
    eerder = JSON.parse(readFileSync(bestand, 'utf8')) as [string, number][];
  } catch {
    // Nog geen metingen, of een half geschreven bestand: dan beginnen we opnieuw.
  }
  const grens = Date.parse(punt[0]) - UUR;
  const uur = [...eerder.filter(([tijd]) => Date.parse(tijd) > grens && tijd < punt[0]), punt].slice(-MAX_PUNTEN);
  writeFileSync(`${bestand}.${process.pid}`, JSON.stringify(uur));
  renameSync(`${bestand}.${process.pid}`, bestand);
  return uur;
}

/** Meet deze computer. Alles komt van het systeem zelf; zonder `/proc` (zoals op een Mac) is er geen meting. */
export async function meetComputer(bestand = join(tmpdir(), 'ovisual-computer.json')): Promise<Computer | undefined> {
  if (!existsSync('/proc/loadavg')) return undefined;
  const soorten = await verdeling();
  const tijd = new Date().toISOString();
  const belasting = Number(readFileSync('/proc/loadavg', 'utf8').split(' ')[0]);
  const rij = existsSync(SLOT) ? telWachtrij(readFileSync('/proc/locks', 'utf8'), statSync(SLOT).ino) : 0;
  const uur = voegMetingToe(bestand, [tijd, belasting]);
  return {
    tijd,
    kernen: availableParallelism(),
    belasting,
    geheugen: geheugenNu(),
    schijf: schijfNu(),
    soorten,
    rij,
    uur,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const meting = await meetComputer();
  if (!meting) throw new Error('Op deze computer kan ik dit niet meten.');
  console.log(JSON.stringify(meting));
}
