import { posix } from 'node:path';
import type { Gebeurtenis, Soort } from '../typen.ts';
import { herkenOpdracht } from './opdracht.ts';
import { leesToetsuitslag } from './toetsuitslag.ts';

interface Blok {
  type?: string;
  id?: string;
  name?: string;
  input?: Record<string, unknown>;
  tool_use_id?: string;
  is_error?: boolean;
  content?: unknown;
}

export interface Logregel {
  uuid?: string;
  timestamp?: string;
  message?: { role?: string; stop_reason?: string | null; content?: unknown };
}

/** Van wie het logboek is. */
export interface Eigenaar {
  agent: string;
  rol: string;
  taak: string;
}

const GEREEDSCHAP: Record<string, Soort> = {
  Read: 'leest',
  Grep: 'leest',
  Glob: 'leest',
  NotebookRead: 'leest',
  Edit: 'schrijft',
  Write: 'schrijft',
  MultiEdit: 'schrijft',
  NotebookEdit: 'schrijft',
  WebSearch: 'zoekt',
  WebFetch: 'zoekt',
  ToolSearch: 'zoekt',
  Agent: 'overlegt',
  Task: 'overlegt',
  SendMessage: 'overlegt',
  AskUserQuestion: 'vraagt',
  SendUserFile: 'overlegt',
  SubagentHandback: 'klaar',
  Monitor: 'wacht',
  TaskOutput: 'wacht',
  'mcp__claude-artifacts__db_write': 'bewaart',
  'mcp__claude-artifacts__db_write_files': 'bewaart',
};

const ZINNEN: Record<Soort, string> = {
  start: 'Begint aan de taak',
  leest: 'Leest code',
  zoekt: 'Zoekt informatie op',
  schrijft: 'Past code aan',
  verwijdert: 'Haalt bestanden weg',
  opdracht: 'Voert een programma uit',
  toets: 'Draait controles',
  bekijkt: 'Bekijkt het resultaat in beeld',
  bewaart: 'Bewaart het werk',
  overlegt: 'Overlegt',
  vraagt: 'Stelt jou een vraag',
  wacht: 'Wacht op een uitkomst',
  klaar: 'Levert het verslag in',
  bestand: 'Bestand veranderd',
  commit: 'Werk bewaard',
  'beurt-om': 'Rondt de beurt af',
};
const BIJZONDER: Record<string, string> = {
  Agent: 'Geeft een agent een opdracht',
  SendMessage: 'Stuurt een bericht aan een agent',
  SendUserFile: 'Stuurt jou een bestand',
  'mcp__claude-artifacts__db_write': 'Brengt nieuws naar de gedeelde kamer',
  'mcp__claude-artifacts__db_write_files': 'Brengt nieuws naar de gedeelde kamer',
};

/** Maakt een pad kort en veilig. Buiten het project: `undefined`. */
export function kortPad(pad: string, wortels: string[]): string | undefined {
  const wortel = wortels.filter((map) => pad.startsWith(`${map}/`)).sort((a, b) => b.length - a.length)[0];
  if (!wortel) return undefined;
  const kort = posix.normalize(pad.slice(wortel.length + 1)).replace(/^\.claude\/worktrees\/[^/]+\//, '');
  return kort.startsWith('..') || /(^|\/)\.(env|claude|huiskamer|git)/.test(kort) ? undefined : kort;
}

const blokken = ({ message }: Logregel) => (Array.isArray(message?.content) ? (message.content as Blok[]) : []);

function vanGebruik(blok: Blok, tijd: string, eigenaar: Eigenaar, wortels: string[]): Gebeurtenis {
  const naam = blok.name ?? '';
  const invoer = blok.input ?? {};
  let soort: Soort = GEREEDSCHAP[naam] ?? 'opdracht';
  let bestanden: string[] = [];
  if (naam === 'Bash') ({ soort, bestanden } = herkenOpdracht(String(invoer.command ?? '')));
  else {
    const pad = kortPad(String(invoer.file_path ?? ''), wortels);
    if (pad) bestanden = [pad];
  }
  const rest = bestanden.length > 1 ? ` en ${bestanden.length - 1} meer` : '';
  const zin = BIJZONDER[naam] ?? ZINNEN[soort];
  const omschrijving = bestanden[0] ? `${zin}: ${bestanden[0]}${rest}` : zin;
  return { id: blok.id!, tijd, ...eigenaar, soort, bestanden, status: 'loopt', omschrijving };
}

const alsTekst = (inhoud: unknown): string =>
  typeof inhoud === 'string' ? inhoud : Array.isArray(inhoud) ? inhoud.map((deel: { text?: string }) => deel.text ?? '').join('\n') : '';

/**
 * Verwerkt één regel van een logboek in `bekend` (op id, dus nooit dubbel).
 * Invoer, uitvoer en gedachten van een agent worden nooit bewaard.
 */
export function verwerkRegel(regel: Logregel, eigenaar: Eigenaar, wortels: string[], bekend: Map<string, Gebeurtenis>): void {
  const tijd = regel.timestamp;
  if (!tijd) return;
  for (const blok of blokken(regel)) {
    if (blok.type === 'tool_use' && blok.id && !bekend.has(blok.id)) bekend.set(blok.id, vanGebruik(blok, tijd, eigenaar, wortels));
    if (blok.type !== 'tool_result') continue;
    const eerder = bekend.get(blok.tool_use_id ?? '');
    if (!eerder || eerder.status !== 'loopt') continue;
    const uitslag = eerder.soort === 'toets' || eerder.soort === 'bewaart' ? leesToetsuitslag(alsTekst(blok.content)) : undefined;
    bekend.set(eerder.id, { ...eerder, status: blok.is_error ? 'fout' : 'gelukt', ...(uitslag && { toetsuitslag: uitslag }) });
  }
  if (regel.message?.stop_reason === 'end_turn' && regel.uuid && !bekend.has(regel.uuid)) {
    bekend.set(regel.uuid, {
      id: regel.uuid,
      tijd,
      ...eigenaar,
      soort: 'beurt-om',
      bestanden: [],
      status: 'gelukt',
      omschrijving: ZINNEN['beurt-om'],
    });
  }
}
