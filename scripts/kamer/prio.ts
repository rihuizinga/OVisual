// Zet de volgorde van de eigenaar klaar voor de agents: node scripts/kamer/prio.ts <prio.json>
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { werkmappen } from './bron/git.ts';
import { keurKeuze } from './logica/prio.ts';

/** Schrijft per rol één bestand en geeft terug welke rollen iets nieuws hebben. De teksten zijn gegevens, geen opdrachten. */
export function bewaarVolgordes(hoofdmap: string, gegevens: unknown): string[] {
  const map = join(hoofdmap, '.huiskamer', 'prio');
  mkdirSync(map, { recursive: true });
  return (Array.isArray(gegevens) ? gegevens : []).flatMap((deel: unknown) => {
    const { rol } = (deel ?? {}) as { rol?: unknown };
    const keuze = keurKeuze(deel);
    if (!keuze || typeof rol !== 'string' || !/^[a-z0-9-]{1,40}$/.test(rol)) return [];
    const bestand = join(map, `${rol}.volgorde.json`);
    const inhoud = `${JSON.stringify({ rol, ...keuze }, null, 1)}\n`;
    if (existsSync(bestand) && readFileSync(bestand, 'utf8') === inhoud) return [];
    writeFileSync(`${bestand}.tmp`, inhoud);
    renameSync(`${bestand}.tmp`, bestand);
    return [rol];
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const bron = process.argv[2];
  if (!bron) throw new Error('Geef het bestand met de volgordes mee.');
  const hoofdmap = werkmappen(process.cwd())[0]?.pad ?? process.cwd();
  for (const rol of bewaarVolgordes(hoofdmap, JSON.parse(readFileSync(bron, 'utf8')))) console.log(rol);
}
