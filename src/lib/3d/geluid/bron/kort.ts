import type { Vloersoort } from '../../wereld/typen';
import { AANTAL_BABBELS } from '../klank/mensen';
import { HANDEN } from '../klank/volk';
import { soortklank, type Klanknaam } from '../klank/voorraad';
import type { Bereik } from '../mix/plaatsing';
import { SOORTEN } from '../soorten/alle';
import type { Kanaal, Kortsoort, Ondergrond, Schoen, Stemkleur, Weerklank, Zone } from '../typen';
import { speelKort, type Kist } from './speler';

/** Een korte klank die zichzelf afmaakt. `speel` geeft de duur in seconden. */
export interface Kortrecept {
  kanaal: Kanaal;
  zone: Zone;
  belang: number;
  bereik: Bereik;
  volume: number;
  /** Klanken die eerst uitgerekend moeten zijn. */
  nodig: readonly Klanknaam[];
  speel: (kist: Kist, naar: AudioNode, begin: number) => number;
}

const laatste = new Map<Kortsoort, number>();

/** Kiest een uitvoering, nooit twee keer achter elkaar dezelfde. */
function kiesVariant(soort: Kortsoort, varianten: number): number {
  const vorige = laatste.get(soort) ?? varianten;
  const kans = Math.floor(Math.random() * Math.max(1, varianten - (vorige < varianten ? 1 : 0)));
  const keuze = varianten > 1 && kans >= vorige ? kans + 1 : kans;
  laatste.set(soort, keuze);
  return keuze;
}

export function kortVan(soort: Kortsoort): Kortrecept {
  const { zone, belang, bereik, volume, varianten, vast } = SOORTEN[soort];
  const naam = soortklank(soort, 0, kiesVariant(soort, varianten));
  const [tempo, hard] = vast ? [1, 1] : [0.96 + Math.random() * 0.08, 0.85 + Math.random() * 0.15];
  return {
    kanaal: 'omgeving', zone, belang, bereik, volume, nodig: [naam],
    speel: (kist, naar, begin) => speelKort(kist, naam, naar, { begin, tempo, volume: hard }),
  };
}

/** Eén klap van iemand die applaudisseert: altijd dezelfde handen, elke keer net anders. */
export function klapVan(wie: number, hard: number): Kortrecept {
  const { zone, belang, bereik, volume, varianten } = SOORTEN.klap;
  const nr = (Math.abs(Math.trunc(wie)) % HANDEN) + HANDEN * Math.floor(Math.random() * (varianten / HANDEN));
  const naam = soortklank('klap', 0, nr);
  return {
    kanaal: 'omgeving', zone, belang, bereik, volume: volume * hard, nodig: [naam],
    speel: (kist, naar, begin) =>
      speelKort(kist, naam, naar, { begin, tempo: 0.98 + Math.random() * 0.04, volume: 0.8 + Math.random() * 0.2 }),
  };
}

const ONDERGROND: Record<Vloersoort, Ondergrond> = {
  straat: 'steen', perron: 'steen', hal: 'tegel', gang: 'tegel', trap: 'tegel', lift: 'metaal', roltrap: 'metaal', deur: 'metaal',
  trein: 'tapijt',
};

/** Hoe ver je per stap komt. Harder lopen is langere én snellere stappen. */
export const staplengte = (snelheid: number) => 0.42 + 0.24 * Math.min(6, Math.max(0, snelheid));

/** Drie uitvoeringen per ondergrond. */
const stappenOp = (grond: Ondergrond): Klanknaam[] => [1, 2, 3].map((nr) => `${grond}${nr}` as Klanknaam);

/** Wat bijna overal ligt; de andere ondergronden rekenen we pas uit als je erop loopt. */
export const STAPKLANKEN: readonly Klanknaam[] = [...new Set(Object.values(ONDERGROND))].flatMap(stappenOp);
export const ALLE_STAPKLANKEN: readonly Klanknaam[] = [
  ...STAPKLANKEN, ...(['asfalt', 'klinker', 'hout', 'gras', 'grind', 'zand', 'sneeuw'] as const).flatMap(stappenOp),
];

/** `laag` is waar de vloer echt van is; zonder laag gaan we af op het soort vloer. */
export const stapnaam = (vloer: Vloersoort, laag: Ondergrond = ONDERGROND[vloer]) => stappenOp(laag)[Math.floor(Math.random() * 3)]!;

/** Ligt er sneeuw, dan loop je op straat daarop. Perrons blijven schoon. */
export const opSneeuw = (vloer: Vloersoort | null | undefined, laag: Ondergrond | undefined, { sneeuw = 0 }: Weerklank) =>
  (vloer === 'straat' && sneeuw > 0.3 ? 'sneeuw' : laag);

/** Hoger klinkt kleiner en harder, lager klinkt zwaarder. */
export const SCHOENKLANK: Record<Schoen, { tempo: number; volume: number }> = {
  zool: { tempo: 1, volume: 0.85 }, sneaker: { tempo: 0.88, volume: 0.5 }, hak: { tempo: 1.42, volume: 1 },
  laars: { tempo: 0.74, volume: 1 },
};

export function voetstapVan(vloer: Vloersoort, snelheid: number, laag?: Ondergrond, schoen: Schoen = 'zool'): Kortrecept {
  const naam = stapnaam(vloer, laag);
  const zool = SCHOENKLANK[schoen];
  const hard = Math.min(1, 0.55 + snelheid * 0.12) * (zool.volume / SCHOENKLANK.zool.volume);
  return {
    kanaal: 'omgeving', zone: vloer === 'trein' ? 'trein' : 'station', belang: 1.5, bereik: { dichtbij: 2, ver: 20 },
    volume: 0.4 * hard, nodig: [naam],
    speel: (kist, naar, begin) =>
      speelKort(kist, naam, naar, { begin, tempo: zool.tempo * (0.93 + Math.random() * 0.14), volume: 0.85 + Math.random() * 0.15 }),
  };
}

/** Dezelfde stap van iemand om je heen. Je eigen stap en al het andere gaan voor als het druk is. */
export const vanEenAnder = (stap: Kortrecept): Kortrecept =>
  ({ ...stap, belang: 0.5, bereik: { dichtbij: 1.5, ver: 12 }, volume: stap.volume * 0.5 });

/** Schat wanneer je voet neerkomt, voor wie dat niet uit het beeld weet. */
export function maakPassen() {
  let meter = 0;
  return (sec: number, snelheid: number): boolean => {
    if (!(snelheid > 0.15)) {
      // De eerste pas na stilstaan klinkt snel, zoals in het echt.
      meter = staplengte(1) * 0.6;
      return false;
    }
    meter += snelheid * sec;
    if (meter < staplengte(snelheid)) return false;
    meter %= staplengte(snelheid);
    return true;
  };
}

/** Vaste stem bij een vast nummer of een vaste naam. */
export function stemkleurVan(wie: string | number): Stemkleur {
  let zaad = 7;
  for (const teken of String(wie)) zaad = (Math.imul(zaad, 31) + teken.charCodeAt(0)) >>> 0;
  const uit = (deler: number) => ((zaad >>> deler) % 97) / 96;
  return { hoogte: 0.62 + uit(0) * 0.85, tempo: 5 + uit(5) * 2.6, zang: 0.25 + uit(11) * 0.75 };
}

const MAX_GREPEN = 14;

export interface Lettergreep {
  na: number;
  klinker: number;
  tempo: number;
  volume: number;
}

/** Lettergrepen bij een zin: pauze bij leestekens, omhoog bij een vraag, omlaag bij een punt. */
export function lettergrepen(tekst: string, { hoogte, tempo, zang }: Stemkleur): Lettergreep[] {
  const delen = [...tekst.toLowerCase().matchAll(/[aeiouyàáèéëïóöü]+|[,.!?;:…]/g)].map(([deel]) => deel);
  const vraag = tekst.trim().endsWith('?');
  const grepen: Lettergreep[] = [];
  let na = 0;
  for (const deel of delen) {
    if (grepen.length >= MAX_GREPEN) break;
    if (/^[,.!?;:…]/.test(deel)) {
      na += 1.2 / tempo;
      continue;
    }
    const nr = grepen.length;
    const melodie = Math.sin(nr * 2.1 + deel.charCodeAt(0)) * 0.13 * zang - nr * 0.008;
    grepen.push({ na, klinker: deel.charCodeAt(0) % AANTAL_BABBELS, tempo: hoogte * (1 + melodie), volume: nr % 2 ? 0.75 : 1 });
    na += (deel.length > 1 ? 1.25 : 1) / tempo;
  }
  const laatste = grepen.at(-1);
  if (laatste) laatste.tempo *= vraag ? 1.18 : 0.93;
  return grepen;
}

/** Zo lang na de schrik zegt iemand er pas iets van. */
const NA_SCHRIK_S = 0.42;
const schrikVan = (tekst: string, { hoogte }: Stemkleur) =>
  ({ na: 0, tempo: hoogte, volume: 2.2, naam: (tekst.length % 2 ? 'schrik0' : 'schrik1') as Klanknaam });

export function babbelVan(tekst: string, stem: Stemkleur, zone: Zone): Kortrecept {
  const zin = lettergrepen(tekst, stem).map((greep) => ({ ...greep, naam: `babbel${greep.klinker}` as Klanknaam }));
  const grepen = stem.schrikt ? [schrikVan(tekst, stem), ...zin.map((greep) => ({ ...greep, na: greep.na + NA_SCHRIK_S }))] : zin;
  return {
    kanaal: 'gesprekken', zone, belang: 1.8, bereik: { dichtbij: 1.8, ver: 14 }, volume: 0.3, nodig: grepen.map(({ naam }) => naam),
    speel: (kist, naar, begin) => grepen.reduce((eind, { na, naam, tempo, volume }) =>
      Math.max(eind, na + speelKort(kist, naam, naar, { begin: begin + na, tempo, volume })), 0),
  };
}
