import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { rolBij, sleutelUit, verhuisdUit } from '../logica/computers.ts';
import { keurComputer } from '../logica/keuring.ts';
import type { Computer, Verhuisd } from '../typen.ts';
import { maakGeheugen } from './geheugen.ts';
import { leesVerslag } from './verslagen.ts';

interface Meting {
  sinds: string;
  computer: Computer;
}
const kaart = (hoofdmap: string, naam: string) => join(hoofdmap, '.huiskamer', naam);

function leesMeting(bestand: string): Meting | undefined {
  try {
    const { sinds, computer } = JSON.parse(readFileSync(bestand, 'utf8')) as Meting;
    return keurComputer(computer, Date.now()) && !Number.isNaN(Date.parse(sinds)) ? { sinds, computer } : undefined;
  } catch {
    return undefined;
  }
}

/** Wie een eigen computer heeft. Dat blijkt uit de meting die de koerier ophaalde, niet uit een vaste lijst. */
export function leesVerhuisd(hoofdmap: string, rollen: string[]): Verhuisd[] {
  const map = kaart(hoofdmap, 'computers');
  if (!existsSync(map)) return [];
  return readdirSync(map)
    .filter((naam) => /^[a-z0-9-]+\.json$/.test(naam))
    .flatMap((naam) => {
      const meting = leesMeting(join(map, naam));
      return meting ? [verhuisdUit(rolBij(basename(naam, '.json'), rollen), meting.computer, meting)] : [];
    });
}

interface Document {
  id: string;
  data: Record<string, unknown>;
  updatedAt?: string;
}

function documenten(tekst: string): Document[] {
  return tekst.split('\n').flatMap((regel) => {
    try {
      const deel = JSON.parse(regel) as Partial<Document>;
      return typeof deel.id === 'string' && deel.data && typeof deel.data === 'object' ? [deel as Document] : [];
    } catch {
      return [];
    }
  });
}

function voegVerslagenToe(bestand: string, regels: unknown): number {
  if (!Array.isArray(regels)) return 0;
  const oud = existsSync(bestand) ? readFileSync(bestand, 'utf8') : '';
  const lees = (regel: string) => leesVerslag('', regel, Date.now());
  const bekend = new Set(oud.split('\n').map((regel) => lees(regel)?.tijd));
  const nieuw = regels
    .flatMap((regel) => lees(JSON.stringify(regel)) ?? [])
    .filter(({ tijd }) => !bekend.has(tijd))
    .sort((a, b) => a.tijd.localeCompare(b.tijd));
  const tekst = nieuw.map((verslag) => `${JSON.stringify({ ...verslag, rol: undefined })}\n`).join('');
  if (tekst) appendFileSync(bestand, `${oud && !oud.endsWith('\n') ? '\n' : ''}${tekst}`);
  return nieuw.length;
}

/**
 * Zet wat agents op een eigen computer in de database schreven op zijn plek: verslagen, lijstjes en metingen.
 * Elke rol telt mee, ook een nieuwe. Is een computer uit de database verdwenen, dan vergeten we hem hier ook.
 */
export function haalOp(hoofdmap: string, tekst: string): string[] {
  const alle = documenten(tekst);
  const geheugen = maakGeheugen(hoofdmap);
  const gezien = geheugen.lees<Record<string, string>>('opgehaald', {});
  const mappen = { verslag: kaart(hoofdmap, 'verslag'), prio: kaart(hoofdmap, 'prio'), computers: kaart(hoofdmap, 'computers') };
  Object.values(mappen).forEach((map) => mkdirSync(map, { recursive: true }));
  const gedaan: string[] = [];
  for (const { id, data, updatedAt = '' } of alle) {
    const [, soort, rol] = /^(verslag|lijst|computer)-([a-z0-9][a-z0-9-]{0,30})$/.exec(id) ?? [];
    if (!rol || (updatedAt && gezien[id] === updatedAt)) continue;
    if (soort === 'verslag') voegVerslagenToe(join(mappen.verslag, `${rol}.jsonl`), data.regels);
    if (soort === 'lijst' && Array.isArray(data.taken))
      writeFileSync(join(mappen.prio, `${rol}.json`), JSON.stringify({ rol, taken: data.taken }));
    if (soort === 'computer') {
      const [computer, bestand] = [keurComputer(data, Date.now()), join(mappen.computers, `${rol}.json`)];
      if (!computer) continue;
      writeFileSync(bestand, JSON.stringify({ sinds: verhuisdUit(rol, computer, leesMeting(bestand)).sinds, computer }));
    }
    gezien[id] = updatedAt;
    gedaan.push(id);
  }
  // Alleen een volledige lijst bewijst dat een computer weg is; de stand zelf staat er altijd in.
  if (alle.some(({ id }) => id === 'nu')) {
    const over = new Set(alle.map(({ id }) => `${sleutelUit(id)}.json`));
    for (const naam of readdirSync(mappen.computers)) if (!over.has(naam)) rmSync(join(mappen.computers, naam));
  }
  geheugen.bewaar('opgehaald', gezien);
  return gedaan;
}
