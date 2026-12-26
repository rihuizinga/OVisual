import type { Plattegrond } from '@/services/ov/types';
import type { Navigatie, Plaats, Vloer } from '../../wereld/typen';
import { maakProjectie } from '../../spoor/wereld';
import { maakSpoorruimte } from '../vloeren/spoorruimte';
import amsterdam from './amsterdam.json';
import delft from './delft.json';
import utrecht from './utrecht.json';
import { hoogteVanPerron, maakNavigatie, vloerenVanPlattegrond, type Stationsvloeren } from '../index';

/** Uitsneden van echte kaartgegevens rond het midden van het station. */
const stations = { delft, utrecht, amsterdam };
export type Proefstation = keyof typeof stations;

export function laadStation(naam: Proefstation) {
  const plattegrond = stations[naam] as unknown as Plattegrond;
  const naar = maakProjectie(plattegrond.station);
  const station = vloerenVanPlattegrond(plattegrond, naar);
  const navigatie = maakNavigatie(station);
  return { station, navigatie, totSpoor: maakSpoormeter(station), perrons: perronplekken(plattegrond, navigatie, naar) };
}

/** Per spoornummer de dichtstbijzijnde plek op het perron waar iemand kan staan. */
function perronplekken({ nummers, perronniveau = 0 }: Plattegrond, navigatie: Navigatie, naar: ReturnType<typeof maakProjectie>) {
  return nummers.flatMap(({ nummer, plek }) => {
    const [x, z] = naar([plek.lat, plek.lng]);
    const kansen: { ver: number; plek: Plaats }[] = [];
    for (let dx = -14; dx <= 14; dx += 0.5) {
      for (let dz = -14; dz <= 14; dz += 0.5) {
        const kans = { x: x + dx, y: hoogteVanPerron(perronniveau), z: z + dz };
        if (navigatie.vloerBij(kans)?.soort === 'perron') kansen.push({ ver: Math.hypot(dx, dz), plek: kans });
      }
    }
    const dichtst = kansen.sort((a, b) => a.ver - b.ver).find((kans) => navigatie.stap(kans.plek, 0.01, 0).x !== kans.plek.x);
    return dichtst ? [{ nummer, plek: dichtst.plek }] : [];
  });
}

/** Meet meters tot het midden van een spoor op ongeveer dezelfde hoogte; Infinity als er geen spoor in de buurt is. */
export function maakSpoormeter({ treinsporen, railhoogte }: Pick<Stationsvloeren, 'treinsporen' | 'railhoogte'>) {
  const ruimte = maakSpoorruimte(treinsporen);
  return ({ x, y, z }: Plaats): number => (Math.abs(y - railhoogte) > 2.5 ? Infinity : ruimte.tot(x, z));
}

/** Punten om de 30 cm langs een route. */
export function langs(route: readonly Plaats[]): Plaats[] {
  return route.slice(1).flatMap((b, i) => {
    const a = route[i]!;
    const delen = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.3));
    return Array.from({ length: delen + 1 }, (_, j) => {
      const t = j / delen;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
    });
  });
}

export const vierkant = (x1: number, z1: number, x2: number, z2: number) => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]] as const;

export const vloer = (id: string, soort: Vloer['soort'], vlak: Vloer['vlak'], y = 0, rest: Partial<Vloer> = {}): Vloer =>
  ({ id, soort, vlak, hoogte: () => y, ...rest });

/** Toeval dat elke keer hetzelfde is. */
export function maakToeval(zaad: number): () => number {
  let stand = zaad;
  return () => {
    stand = (stand * 1664525 + 1013904223) % 4294967296;
    return stand / 4294967296;
  };
}
