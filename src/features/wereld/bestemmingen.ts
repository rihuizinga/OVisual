import type { Pleksoort, Stationsplek, Stationswereld } from '@/lib/3d/station/typen';
import type { Plaats } from '@/lib/3d/wereld/typen';

export interface Bestemming {
  id: string;
  naam: string;
  /** Meerdere plekken kan, zoals twee ingangen: dan ga je naar de dichtstbijzijnde. */
  plekken: Plaats[];
}

export interface Bestemmingsgroep {
  kop: string;
  bestemmingen: Bestemming[];
}

const VOORZIENINGEN: Partial<Record<Pleksoort, string>> = {
  toilet: 'Toilet',
  kluis: 'Kluisjes',
  kaartautomaat: 'Kaartautomaat',
  vertrekbord: 'Vertrekbord',
};

const opNummer = (a: Bestemming, b: Bestemming) => a.naam.localeCompare(b.naam, 'nl', { numeric: true });

/** Voegt plekken met dezelfde naam samen. */
function verzamel(plekken: readonly Stationsplek[], namen: (plek: Stationsplek) => readonly string[]): Bestemming[] {
  const lijst = new Map<string, Bestemming>();
  for (const plek of plekken) {
    for (const naam of namen(plek)) {
      const { x, y, z } = plek;
      const al = lijst.get(naam) ?? { id: naam, naam, plekken: [] };
      al.plekken.push({ x, y, z });
      lijst.set(naam, al);
    }
  }
  return [...lijst.values()];
}

/** Waar je je personage in één keer heen kunt laten lopen: eerst de sporen, dan de uitgang, dan de rest. */
export function maakBestemmingen({ plekken }: Pick<Stationswereld, 'plekken'>): Bestemmingsgroep[] {
  const wacht = plekken.filter(({ soort }) => soort === 'wachtplek' || soort === 'instap');
  return [
    { kop: 'Sporen', bestemmingen: verzamel(wacht, ({ sporen }) => sporen.map((spoor) => `Spoor ${spoor}`)).sort(opNummer) },
    { kop: 'Naar buiten', bestemmingen: verzamel(plekken, ({ soort }) => (soort === 'ingang' ? ['Uitgang'] : [])) },
    { kop: 'Winkels', bestemmingen: verzamel(plekken, ({ soort, naam }) => (soort === 'winkel' && naam ? [naam] : [])).sort(opNummer) },
    { kop: 'Voorzieningen', bestemmingen: verzamel(plekken, ({ soort }) => [VOORZIENINGEN[soort]].filter((naam) => naam !== undefined)) },
  ].filter(({ bestemmingen }) => bestemmingen.length > 0);
}

/** Van dichtbij naar ver; een andere verdieping telt als een stuk verder lopen. */
export function opAfstand(plekken: readonly Plaats[], ik: Plaats): Plaats[] {
  const ver = ({ x, y, z }: Plaats) => Math.hypot(x - ik.x, z - ik.z) + Math.abs(y - ik.y) * 4;
  return [...plekken].sort((a, b) => ver(a) - ver(b));
}
