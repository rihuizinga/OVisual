import type { Pleksoort, Stationsplek, Stationswereld } from '@/lib/3d/station/typen';
import type { Plaats, Stand } from '@/lib/3d/wereld/typen';

/** Waar je heen loopt, en wat je daar wilt zien. */
export interface Doel {
  naam: string;
  /** Zo ver gaat de camera naar achteren, zodat bijvoorbeeld een heel bord in beeld past. */
  kijkafstand?: number;
  /** Rustiger dan je normale tempo, in meter per seconde. */
  tempo?: number;
  /** Wat je daar meteen doet; dan zeggen we niet apart dat je er bent. */
  na?: () => void;
}

export interface Bestemming extends Doel {
  id: string;
  /** Meerdere plekken kan, zoals twee ingangen: dan ga je naar de dichtstbijzijnde. */
  plekken: Stand[];
  /** De weg erheen is er nog niet; je kunt dit nog niet kiezen. */
  wacht?: boolean;
}

export interface Bestemmingsgroep {
  kop: string;
  /** Waarom je sommige plekken nog niet kunt kiezen. */
  uitleg?: string;
  bestemmingen: Bestemming[];
}

const VOORZIENINGEN: Partial<Record<Pleksoort, string>> = {
  toilet: 'Toilet',
  kluis: 'Kluisjes',
  stalling: 'Fietsenstalling',
  kaartautomaat: 'Kaartautomaat',
  vertrekbord: 'Vertrekbord',
};

/** Boven aan de helling ben je nog niet in de stalling. */
const isEindpunt = ({ soort, eind }: Stationsplek) => !(soort === 'stalling' && eind === 'boven');

/** Balies heten zoals ze heten; de rest heeft een vaste naam. */
const voorziening = ({ soort, naam: eigen }: Stationsplek) =>
  [soort === 'informatie' ? eigen : VOORZIENINGEN[soort]].filter((naam) => naam !== undefined);

const HEEL_BORD_M = 8.5;

const opNummer = (a: Bestemming, b: Bestemming) => a.naam.localeCompare(b.naam, 'nl', { numeric: true });

/** Voegt plekken met dezelfde naam samen. */
function verzamel(plekken: readonly Stationsplek[], namen: (plek: Stationsplek) => readonly string[]): Bestemming[] {
  const lijst = new Map<string, Bestemming>();
  for (const plek of plekken) {
    for (const naam of namen(plek)) {
      const { x, y, z, hoek } = plek;
      const al = lijst.get(naam) ?? { id: naam, naam, plekken: [], ...(plek.soort === 'vertrekbord' && { kijkafstand: HEEL_BORD_M }) };
      al.plekken.push({ x, y, z, hoek });
      lijst.set(naam, al);
    }
  }
  return [...lijst.values()];
}

/** Elke kant van het station apart; hoort er geen naam bij, dan ga je naar de dichtstbijzijnde. */
const uitgangen = (plekken: readonly Stationsplek[]) =>
  verzamel(plekken, ({ soort, naam }) => (soort === 'ingang' ? [naam ?? 'Uitgang'] : [])).sort(opNummer);

/** Waar je je personage in één keer heen kunt laten lopen: eerst de sporen, dan de uitgang, dan de rest. */
export function maakBestemmingen({ plekken, piano }: Pick<Stationswereld, 'plekken' | 'piano'>): Bestemmingsgroep[] {
  const wacht = plekken.filter(({ soort }) => soort === 'wachtplek' || soort === 'instap');
  const spelen = piano ? [{ id: 'Piano', naam: 'Piano', plekken: [piano.sta] }] : [];
  return [
    { kop: 'Sporen', bestemmingen: verzamel(wacht, ({ sporen }) => sporen.map((spoor) => `Spoor ${spoor}`)).sort(opNummer) },
    { kop: 'Naar buiten', bestemmingen: uitgangen(plekken) },
    { kop: 'Winkels', bestemmingen: verzamel(plekken, ({ soort, naam }) => (soort === 'winkel' && naam ? [naam] : [])).sort(opNummer) },
    { kop: 'Voorzieningen', bestemmingen: [...verzamel(plekken.filter(isEindpunt), voorziening), ...spelen] },
  ].filter(({ bestemmingen }) => bestemmingen.length > 0);
}

/** Van dichtbij naar ver; een andere verdieping telt als een stuk verder lopen. */
export function opAfstand<P extends Plaats>(plekken: readonly P[], ik: Plaats): P[] {
  const ver = ({ x, y, z }: Plaats) => Math.hypot(x - ik.x, z - ik.z) + Math.abs(y - ik.y) * 4;
  return [...plekken].sort((a, b) => ver(a) - ver(b));
}

/** Fietsen die je ergens hebt neergezet, en waar je er een huurt. */
export const fietsgroep = (fietsen: readonly { id: string; naam: string; plek: Stand }[]): Bestemmingsgroep[] =>
  (fietsen.length ? [{ kop: 'Fiets', bestemmingen: fietsen.map(({ id, naam, plek }) => ({ id, naam, plekken: [plek] })) }] : []);
