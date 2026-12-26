import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Wijziging } from '../typen.ts';
import { boom, commits, type Commit, git, HOOFDTAK } from './git.ts';

const MAPPEN = ['src', 'server', 'scripts', 'docs', 'public', '.github'];
const LOS = /^[\w.-]+\.(ts|js|json|md|html|yaml)$/;
export const TEKST = /\.(tsx?|js|css|json|md|html|ya?ml|svg)$/;

const afdrukken = new Map<string, { merk: string; hash: string }>();

/** Dezelfde vingerafdruk als git, zodat we een andere werkmap kunnen vergelijken zonder daar git te draaien. */
export function vingerafdruk(bestand: string): { hash: string; tijd: string } {
  const { mtimeMs, size } = statSync(bestand);
  const merk = `${mtimeMs}:${size}`;
  const eerder = afdrukken.get(bestand);
  const tijd = new Date(mtimeMs).toISOString();
  if (eerder?.merk === merk) return { hash: eerder.hash, tijd };
  const inhoud = readFileSync(bestand);
  const hash = createHash('sha1').update(`blob ${inhoud.length}\0`).update(inhoud).digest('hex');
  afdrukken.set(bestand, { merk, hash });
  return { hash, tijd };
}

export function bestandenOnder(wortel: string): string[] {
  const los = readdirSync(wortel).filter((naam) => LOS.test(naam));
  const diep = MAPPEN.filter((map) => existsSync(join(wortel, map))).flatMap((map) =>
    readdirSync(join(wortel, map), { recursive: true, withFileTypes: true })
      .filter((deel) => deel.isFile())
      .map((deel) => join(deel.parentPath, deel.name).slice(wortel.length + 1)),
  );
  return [...los, ...diep];
}

const telRegels = (bestand: string) => (TEKST.test(bestand) ? readFileSync(bestand, 'utf8').trimEnd().split('\n').length : 0);

export interface Werk {
  wijzigingen: Wijziging[];
  commits: Commit[];
  basis: string;
}

/** Wat er in een werkmap anders is dan op het punt waar de tak begon. */
export function vergelijkWerkmap(project: string, wortel: string, tak: string): Werk {
  const basis = git(project, 'merge-base', HOOFDTAK, tak).trim();
  if (!basis || !existsSync(wortel)) return { wijzigingen: [], commits: [], basis };
  const begin = boom(project, basis);
  const bewaardeStand = boom(project, tak);
  const gezien = new Set<string>();
  const wijzigingen: Wijziging[] = [];
  for (const pad of bestandenOnder(wortel)) {
    gezien.add(pad);
    const { hash, tijd } = vingerafdruk(join(wortel, pad));
    if (begin.get(pad) === hash) continue;
    const soort = begin.has(pad) ? 'gewijzigd' : 'nieuw';
    wijzigingen.push({ pad, soort, tijd, regels: telRegels(join(wortel, pad)), bewaard: bewaardeStand.get(pad) === hash });
  }
  for (const pad of begin.keys()) {
    if (gezien.has(pad) || !(MAPPEN.some((map) => pad.startsWith(`${map}/`)) || LOS.test(pad))) continue;
    const map = join(wortel, dirname(pad));
    const tijd = statSync(existsSync(map) ? map : wortel).mtime.toISOString();
    wijzigingen.push({ pad, soort: 'verwijderd', tijd, regels: 0, bewaard: !bewaardeStand.has(pad) });
  }
  return { wijzigingen, commits: commits(project, `${basis}..${tak}`), basis };
}
