import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Plaats } from '@/lib/3d/wereld/typen';
import type { Coordinaat } from '@/services/ov/types';
import type { Wegstand } from '../plaats/stad';
import type { Bestemming, Bestemmingsgroep } from '../spel/bestemmingen';

interface Stadsdoel {
  naam: string;
  /** Zo zeg je dat je er bent. */
  hier: string;
  plek: [lat: number, lng: number];
  /** Hiernaar kijk je als je er bent. */
  kijk: [lat: number, lng: number];
}

/** Bekende plekken in de stad, per station. De plek ligt op straat; dat bewaakt `centrum.test.ts`. */
export const STADSDOELEN: Readonly<Record<string, readonly Stadsdoel[]>> = {
  DT: [
    { naam: 'Markt', hier: 'op de Markt', plek: [52.011519, 4.359205], kijk: [52.012103, 4.360329] },
    { naam: 'Nieuwe Kerk', hier: 'bij de Nieuwe Kerk', plek: [52.011833, 4.359817], kijk: [52.012103, 4.360329] },
    { naam: 'Oude Kerk', hier: 'bij de Oude Kerk', plek: [52.012354, 4.355747], kijk: [52.012579, 4.355834] },
  ],
};

/** Zo dicht bij een bekende plek zeggen we dat je er bent. */
const HIER_M = 35;

/** Bij welke bekende plek in de stad je bent, zoals "op de Markt"; null als er geen in de buurt is. */
export function stadsplek(midden: Coordinaat, code: string, bij = HIER_M): (plek: Pick<Plaats, 'x' | 'z'>) => string | null {
  const naar = maakProjectie(midden);
  const plekken = (STADSDOELEN[code] ?? []).map(({ hier, plek }) => ({ hier, midden: naar(plek) }));
  return ({ x, z }) => {
    const [dichtst] = plekken.map(({ hier, midden: [a, b] }) => ({ hier, ver: Math.hypot(a - x, b - z) })).sort((a, b) => a.ver - b.ver);
    return dichtst && dichtst.ver < bij ? dichtst.hier : null;
  };
}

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
