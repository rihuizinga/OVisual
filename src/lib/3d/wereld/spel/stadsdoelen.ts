import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Plaats } from '@/lib/3d/wereld/typen';
import type { Coordinaat } from '@/services/ov/types';
import type { Wegstand } from '../plaats/stad';
import type { Bestemming, Bestemmingsgroep } from './bestemmingen';

interface Stadsdoel {
  naam: string;
  plek: [lat: number, lng: number];
  /** Hiernaar kijk je als je er bent. */
  kijk: [lat: number, lng: number];
}

/** Bekende plekken in de stad, per station. De plek ligt op straat; dat bewaakt `centrum.test.ts`. */
export const STADSDOELEN: Readonly<Record<string, readonly Stadsdoel[]>> = {
  DT: [
    { naam: 'Markt', plek: [52.011519, 4.359205], kijk: [52.012103, 4.360329] },
    { naam: 'Nieuwe Kerk', plek: [52.011833, 4.359817], kijk: [52.012103, 4.360329] },
    { naam: 'Oude Kerk', plek: [52.012354, 4.355747], kijk: [52.012579, 4.355834] },
  ],
};

/** Waar je in de stad heen kunt lopen. Wordt de weg erheen nog gelegd, dan staat de plek er al, met die uitleg erbij. */
export function stadsdoelen(midden: Coordinaat, code: string, weg: (plek: Plaats) => Wegstand): Bestemmingsgroep[] {
  const naar = maakProjectie(midden);
  const bestemmingen = (STADSDOELEN[code] ?? []).flatMap(({ naam, plek, kijk }): Bestemming[] => {
    const [[x, z], [kx, kz]] = [naar(plek), naar(kijk)];
    const stand = weg({ x, y: 0, z });
    if (!stand) return [];
    const plekken = [{ x, y: 0, z, hoek: Math.atan2(kx - x, z - kz) }];
    return [{ id: `stad:${naam}`, naam, plekken, ...(stand === 'bezig' && { wacht: true }) }];
  });
  if (bestemmingen.length === 0) return [];
  const uitleg = bestemmingen.some(({ wacht }) => wacht) ? { uitleg: 'De weg erheen wordt nog gelegd.' } : {};
  return [{ kop: 'In de stad', bestemmingen, ...uitleg }];
}
