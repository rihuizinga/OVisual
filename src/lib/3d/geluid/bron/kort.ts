import type { Vloersoort } from '../../wereld/typen';
import { AANTAL_BABBELS, type Ondergrond } from '../klank/mensen';
import type { Klanknaam } from '../klank/voorraad';
import type { Bereik } from '../mix/plaatsing';
import type { Kanaal, Kortsoort, Stemkleur, Zone } from '../typen';
import { speelKort, type Kist } from './speler';

/** Een korte klank die zichzelf afmaakt. `speel` geeft de duur in seconden. */
export interface Kortrecept {
  kanaal: Kanaal;
  zone: Zone;
  belang: number;
  bereik: Bereik;
  volume: number;
  speel: (kist: Kist, naar: AudioNode, begin: number) => number;
}

const speelNaam = (naam: Klanknaam): Kortrecept['speel'] => (kist, naar, begin) => speelKort(kist, naam, naar, { begin });

const station = (naam: Klanknaam, volume: number, ver: number, belang = 1): Kortrecept =>
  ({ kanaal: 'omgeving', zone: 'station', belang, bereik: { dichtbij: 2.5, ver }, volume, speel: speelNaam(naam) });

/** Het fluitje draagt ver: ook aan het eind van het perron moet je weten dat de deuren dichtgaan. */
const FLUITJE: Kortrecept = { ...station('fluitje', 0.85, 90, 2.5), bereik: { dichtbij: 7, ver: 90 } };

export const KORT: Record<Kortsoort, Kortrecept> = {
  liftbel: station('liftbel', 0.4, 25),
  kaartpiep: station('kaartpiep', 0.34, 18),
  poortje: station('poortje', 0.45, 18, 0.8),
  deurpiep: station('deurpiep', 0.5, 35, 1.6),
  deurOpen: station('deurOpen', 0.42, 25, 1.4),
  deurDicht: station('deurDicht', 0.46, 25, 1.4),
  fluitje: FLUITJE,
  telefoon: station('telefoon', 0.3, 16),
  koffie: station('koffie', 0.42, 14, 0.9),
  bank: station('bank', 0.34, 10, 0.7),
};

const ONDERGROND: Record<Vloersoort, Ondergrond> = {
  straat: 'steen', perron: 'steen', hal: 'tegel', gang: 'tegel', trap: 'tegel', lift: 'metaal', roltrap: 'metaal', deur: 'metaal',
  trein: 'tapijt',
};

/** Hoe ver je per stap komt. Harder lopen is langere én snellere stappen. */
export const staplengte = (snelheid: number) => 0.42 + 0.24 * Math.min(6, Math.max(0, snelheid));

export const stapnaam = (vloer: Vloersoort) => `${ONDERGROND[vloer]}${1 + Math.floor(Math.random() * 3)}` as Klanknaam;

export function voetstapVan(vloer: Vloersoort, snelheid: number): Kortrecept {
  const naam = stapnaam(vloer);
  const hard = Math.min(1, 0.55 + snelheid * 0.12);
  return {
    kanaal: 'omgeving', zone: vloer === 'trein' ? 'trein' : 'station', belang: 1.5, bereik: { dichtbij: 2, ver: 20 },
    volume: 0.4 * hard,
    speel: (kist, naar, begin) =>
      speelKort(kist, naam, naar, { begin, tempo: 0.93 + Math.random() * 0.14, volume: 0.85 + Math.random() * 0.15 }),
  };
}

/** Houdt bij wanneer je voet neerkomt. Loopt het beeld zelf al met voeten mee, gebruik dan `voetstap` rechtstreeks. */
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

export function babbelVan(tekst: string, stem: Stemkleur, zone: Zone): Kortrecept {
  return {
    kanaal: 'gesprekken', zone, belang: 1.8, bereik: { dichtbij: 1.8, ver: 14 }, volume: 0.3,
    speel: (kist, naar, begin) => lettergrepen(tekst, stem).reduce((eind, { na, klinker, tempo, volume }) =>
      Math.max(eind, na + speelKort(kist, `babbel${klinker}` as Klanknaam, naar, { begin: begin + na, tempo, volume })), 0),
  };
}
