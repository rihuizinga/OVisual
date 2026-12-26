import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Plaats } from '@/lib/3d/wereld/typen';
import type { Coordinaat } from '@/services/ov/types';
import type { Bestemmingsgroep } from './bestemmingen';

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

/** Waar je in de stad heen kunt lopen, zolang het op de kaart staat. */
export function stadsdoelen(midden: Coordinaat, code: string, kent: (plek: Plaats) => boolean): Bestemmingsgroep[] {
  const naar = maakProjectie(midden);
  const bestemmingen = (STADSDOELEN[code] ?? []).flatMap(({ naam, plek, kijk }) => {
    const [[x, z], [kx, kz]] = [naar(plek), naar(kijk)];
    return kent({ x, y: 0, z }) ? [{ id: `stad:${naam}`, naam, plekken: [{ x, y: 0, z, hoek: Math.atan2(kx - x, z - kz) }] }] : [];
  });
  return bestemmingen.length > 0 ? [{ kop: 'In de stad', bestemmingen }] : [];
}

/** Het zoeken van deze routes duurt soms nog te lang. Pas op `true` als een route er snel is. */
const STAD_IN_LIJST: boolean = false;

/** De stadsdoelen die in "Loop naar" staan. */
export const stadsdoelenInLijst: typeof stadsdoelen = (...wat) => (STAD_IN_LIJST ? stadsdoelen(...wat) : []);
