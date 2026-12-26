import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { rolBij, verhuisdUit } from '../logica/computers.ts';
import { keurComputer } from '../logica/keuring.ts';
import type { Computer, Verhuisd, Verslag } from '../typen.ts';
import { maakGeheugen } from './geheugen.ts';
import { leesVerslag } from './verslagen.ts';

/** Zonder `computer` weten we alleen uit het verslag dat iemand verhuisd is. */
interface Meting {
  sinds: string;
  laatst: string;
  computer?: Computer;
}
const kaart = (hoofdmap: string, naam: string) => join(hoofdmap, '.huiskamer', naam);

function leesMeting(bestand: string): Meting | undefined {
  try {
    const meting = JSON.parse(readFileSync(bestand, 'utf8')) as Meting;
    const klopt = [meting.sinds, meting.laatst].every((tijd) => !Number.isNaN(Date.parse(tijd)));
    return klopt && (!meting.computer || keurComputer(meting.computer, Date.now())) ? meting : undefined;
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
      if (!meting) return [];
      const { sinds, laatst, computer } = meting;
      const rol = rolBij(basename(naam, '.json'), rollen);
      return [{ ...(computer ? verhuisdUit(rol, computer) : { rol, kaal: true }), sinds, laatst }];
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

const leesRegels = (regels: unknown) =>
  (Array.isArray(regels) ? regels : [])
    .flatMap((regel) => leesVerslag('', JSON.stringify(regel), Date.now()) ?? [])
    .sort((a, b) => a.tijd.localeCompare(b.tijd));

function voegVerslagenToe(bestand: string, regels: Verslag[]): void {
  const oud = existsSync(bestand) ? readFileSync(bestand, 'utf8') : '';
  const bekend = new Set(oud.split('\n').map((regel) => leesVerslag('', regel, Date.now())?.tijd));
  const nieuw = regels.filter(({ tijd }) => !bekend.has(tijd));
  const tekst = nieuw.map((verslag) => `${JSON.stringify({ ...verslag, rol: undefined })}\n`).join('');
  if (tekst) appendFileSync(bestand, `${oud && !oud.endsWith('\n') ? '\n' : ''}${tekst}`);
}

/** Onthoudt per rol sinds wanneer die op een eigen computer werkt, en het laatste teken daarvan. */
function werkVerhuisdBij(map: string, alle: Document[]): void {
  const perRol = Map.groupBy(alle, ({ id }) => /^(?:verslag|computer)-([a-z0-9][a-z0-9-]{0,30})$/.exec(id)?.[1] ?? '');
  perRol.delete('');
  for (const [rol, delen] of perRol) {
    const bestand = join(map, `${rol}.json`);
    const regels = leesRegels(delen.find(({ id }) => id.startsWith('verslag-'))?.data.regels);
    const computer = keurComputer(delen.find(({ id }) => id === `computer-${rol}`)?.data, Date.now());
    const uitMeting = computer && verhuisdUit(rol, computer);
    const tijden = [leesMeting(bestand)?.sinds, uitMeting?.sinds, uitMeting?.laatst, regels[0]?.tijd, regels.at(-1)?.tijd]
      .flatMap((tijd) => (tijd ? [new Date(tijd).toISOString()] : []))
      .sort();
    if (tijden.length === 0) continue;
    writeFileSync(bestand, JSON.stringify({ sinds: tijden[0]!, laatst: tijden.at(-1)!, computer } satisfies Meting));
  }
  // Alleen een volledige lijst bewijst dat iemand weg is; de stand zelf staat er altijd in.
  if (!alle.some(({ id }) => id === 'nu')) return;
  for (const naam of readdirSync(map)) if (!perRol.has(basename(naam, '.json'))) rmSync(join(map, naam));
}

/**
 * Zet wat agents op een eigen computer in de database schreven op zijn plek: verslagen, lijstjes en metingen.
 * Elke rol telt mee, ook een nieuwe. Wie uit de database verdwenen is, vergeten we hier ook.
 */
export function haalOp(hoofdmap: string, tekst: string): string[] {
  const alle = documenten(tekst);
  const geheugen = maakGeheugen(hoofdmap);
  const gezien = geheugen.lees<Record<string, string>>('opgehaald', {});
  const mappen = { verslag: kaart(hoofdmap, 'verslag'), prio: kaart(hoofdmap, 'prio'), computers: kaart(hoofdmap, 'computers') };
  Object.values(mappen).forEach((map) => mkdirSync(map, { recursive: true }));
  const gedaan: string[] = [];
  for (const { id, data, updatedAt = '' } of alle) {
    const [, soort, rol] = /^(verslag|lijst)-([a-z0-9][a-z0-9-]{0,30})$/.exec(id) ?? [];
    if (!rol || (updatedAt && gezien[id] === updatedAt)) continue;
    if (soort === 'verslag') voegVerslagenToe(join(mappen.verslag, `${rol}.jsonl`), leesRegels(data.regels));
    if (soort === 'lijst' && Array.isArray(data.taken))
      writeFileSync(join(mappen.prio, `${rol}.json`), JSON.stringify({ rol, taken: data.taken }));
    gezien[id] = updatedAt;
    gedaan.push(id);
  }
  werkVerhuisdBij(mappen.computers, alle);
  geheugen.bewaar('opgehaald', gezien);
  return gedaan;
}
