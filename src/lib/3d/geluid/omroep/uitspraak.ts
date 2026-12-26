import { klok } from '@/lib/nederlandseTijd';

const TOT_TWINTIG = [
  'nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien',
  'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien',
];
const TIENTALLEN = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];

/** Getal in woorden, van 0 tot en met 999. Daarbuiten blijven het cijfers. */
export function getal(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999) return String(n);
  if (n < 20) return TOT_TWINTIG[n]!;
  if (n < 100) {
    const [tien, een] = [TIENTALLEN[Math.floor(n / 10)]!, n % 10];
    if (een === 0) return tien;
    const voor = een === 1 ? 'een' : TOT_TWINTIG[een]!;
    return `${voor}${voor.endsWith('e') ? 'ën' : 'en'}${tien}`;
  }
  const [honderd, rest] = [Math.floor(n / 100), n % 100];
  const begin = honderd === 1 ? 'honderd' : `${TOT_TWINTIG[honderd]!}honderd`;
  return rest === 0 ? begin : `${begin}${rest === 1 ? 'een' : getal(rest)}`;
}

/** "één minuut" of "vijf minuten". */
export function minuten(n: number): string {
  return `${getal(n)} ${n === 1 ? 'minuut' : 'minuten'}`;
}

const uur = (u: number) => getal(((u + 11) % 12) + 1);
/** Kleine aantallen klinken los vreemd: "twee minuten over drie", maar wel "zeven over drie". */
const kort = (m: number) => (m < 5 ? minuten(m) : getal(m));

/** Een kloktijd zoals je die zegt: 15:40 is "tien over half vier". */
export function kloktijd(tijd: string): string {
  const [u, m] = tijd.split(':').map(Number) as [number, number];
  if (m === 0) return `${uur(u)} uur`;
  if (m === 15) return `kwart over ${uur(u)}`;
  if (m === 30) return `half ${uur(u + 1)}`;
  if (m === 45) return `kwart voor ${uur(u + 1)}`;
  if (m < 15) return `${kort(m)} over ${uur(u)}`;
  if (m < 30) return `${kort(30 - m)} voor half ${uur(u + 1)}`;
  if (m < 45) return `${kort(m - 30)} over half ${uur(u + 1)}`;
  return `${kort(60 - m)} voor ${uur(u + 1)}`;
}

/** "spoor vijf b". Twee letters worden "vijf a en b". */
export function spoorwoord(spoor: string): string {
  const [, nummer, letters] = /^\s*(\d+)\s*([a-z](?:\s*[-/]?\s*[a-z])*)?\s*$/i.exec(spoor) ?? [];
  if (!nummer) return `spoor ${spoor.trim()}`;
  const los = letters?.toLowerCase().match(/[a-z]/g) ?? [];
  return ['spoor', getal(Number(nummer)), los.join(' en ')].filter(Boolean).join(' ');
}

/** Alleen afkortingen waarvan de betekenis vaststaat; de rest blijft zoals de bron het schrijft. */
const VOLUIT: [RegExp, string][] = [
  [/^A'dam\b/, 'Amsterdam'],
  [/^R'dam\b/, 'Rotterdam'],
  [/^Den Haag HS$/, 'Den Haag Hollands Spoor'],
  // Dit zijn geen centrale stations.
  [/^Schiedam C\.?$/, 'Schiedam Centrum'],
  [/^Heemstede-A\.?$/, 'Heemstede-Aerdenhout'],
  [/^Den Haag (?:Laan (?:v\.?|van) )?NOI$/, 'Den Haag Laan van Nieuw Oost-Indië'],
  [/\bBijlmer A\.?$/, 'Bijlmer ArenA'],
  [/\bAirp\.$/, 'Airport'],
  [/\bHbf\.?$/, 'Hauptbahnhof'],
  [/ (?:C\.?|CS)$/, ' Centraal'],
];

export function stationsnaam(naam: string): string {
  return VOLUIT.reduce((tekst, [kort, lang]) => tekst.replace(kort, lang), naam.trim().replace(/\s+/g, ' '));
}

/** Namen die een stem anders verkeerd leest. */
export function stationUitspraak(naam: string): string {
  return stationsnaam(naam)
    .replace(/^['’]s-Hertogenbosch/i, 'Den Bosch')
    .replace(/^['’]t /i, 'het ')
    .replace(/\//g, ' ');
}

/** "a, b en c". */
export function opsomming(delen: readonly string[]): string {
  if (delen.length < 2) return delen[0] ?? '';
  return `${delen.slice(0, -1).join(', ')} en ${delen.at(-1)!}`;
}

/** Zelfde bericht, twee vormen: in beeld lees je cijfers, een stem heeft woorden nodig. */
export interface Taal {
  tijd: (iso: string) => string;
  spoor: (spoor: string) => string;
  station: (naam: string) => string;
}

export const LEES: Taal = { tijd: klok, spoor: (spoor) => `spoor ${spoor.trim()}`, station: stationsnaam };
export const ZEG: Taal = { tijd: (iso) => kloktijd(klok(iso)), spoor: spoorwoord, station: stationUitspraak };

/** Schrijft een zin in beide vormen. */
export function tweevoud(schrijf: (taal: Taal) => string): { tekst: string; spraak: string } {
  return { tekst: schrijf(LEES), spraak: schrijf(ZEG) };
}
