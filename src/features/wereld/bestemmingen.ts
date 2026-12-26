import type { Pleksoort, Stationswereld } from '@/lib/3d/station/typen';
import type { Plaats } from '@/lib/3d/wereld/typen';

export interface Bestemming {
  id: string;
  naam: string;
  /** Meerdere plekken kan, zoals twee ingangen: dan ga je naar de dichtstbijzijnde. */
  plekken: Plaats[];
}

const NAMEN: Partial<Record<Pleksoort, string>> = {
  toilet: 'Toilet',
  kluis: 'Kluisjes',
  kaartautomaat: 'Kaartautomaat',
  vertrekbord: 'Vertrekbord',
  ingang: 'Uitgang',
};

const op = ({ x, y, z }: Plaats): Plaats => ({ x, y, z });

/** Waar je je personage in één keer heen kunt laten lopen: eerst de sporen, dan de rest. */
export function maakBestemmingen({ plekken }: Pick<Stationswereld, 'plekken'>): Bestemming[] {
  const lijst = new Map<string, Bestemming>();
  const voeg = (id: string, naam: string, plek: Plaats) => {
    const al = lijst.get(id);
    if (al) al.plekken.push(op(plek));
    else lijst.set(id, { id, naam, plekken: [op(plek)] });
  };
  const perSpoor = plekken.filter(({ soort }) => soort === 'wachtplek' || soort === 'instap');
  const sporen = [...new Set(perSpoor.flatMap(({ sporen: bij }) => bij))].sort((a, b) => a.localeCompare(b, 'nl', { numeric: true }));
  for (const spoor of sporen) {
    for (const plek of perSpoor) if (plek.sporen.includes(spoor)) voeg(`spoor-${spoor}`, `Spoor ${spoor}`, plek);
  }
  for (const plek of plekken) {
    if (plek.soort === 'winkel' && plek.naam) voeg(`winkel-${plek.naam}`, plek.naam, plek);
    const naam = NAMEN[plek.soort];
    if (naam) voeg(plek.soort, naam, plek);
  }
  return [...lijst.values()];
}

/** Van dichtbij naar ver; een andere verdieping telt als een stuk verder lopen. */
export function opAfstand(plekken: readonly Plaats[], ik: Plaats): Plaats[] {
  const ver = ({ x, y, z }: Plaats) => Math.hypot(x - ik.x, z - ik.z) + Math.abs(y - ik.y) * 4;
  return [...plekken].sort((a, b) => ver(a) - ver(b));
}
