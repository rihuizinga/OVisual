import type { Punt } from '../../spoor/spoorpad';

/**
 * Maten van de rondvaartboot Hugo de Groot, in meters. De lengte is geschat van een luchtfoto, de rest van foto's; niets is gemeten.
 *
 * In de boot is x opzij (stuurboord is plus), y omhoog vanaf het water en z naar achteren; het nulpunt is het midden van de boot.
 */
export const LANG = 11.8;
export const HALF = 1.42;
export const VOOR = -LANG / 2;
export const ACHTER = LANG / 2;

/** De vloer ligt net boven het water: anders zou het water door de boot heen te zien zijn. */
export const VLOER = 0.03;
export const HOOG = { boord: 0.5, boegdek: 0.64, boeg: 0.86, rand: 0.64, knik: 1.16, schouder: 1.7, nok: 1.78 } as const;

/** Binnenkant van de kuip. */
export const BINNEN = 1.2;
/** Vanaf hier is de boot open tot op de vloer: van het dashboard tot het schot achterin. */
export const KUIP = { van: -4, tot: 4.3 } as const;
export const HUT = { knie: -4.6, tot: -3.1 } as const;
export const KAP = { van: -2.1, tot: 3.1, vakken: 4 } as const;

/** Hier wordt de romp rond: de stompe boeg en de korte hoeken achter. */
const BOEG = { van: -3.6, macht: 2.3 } as const;
const HEK = { van: 5.35, macht: 2.6 } as const;
const STAPPEN = 14;

/** Een kwart van een afgeronde rechthoek, van opzij (0) naar het midden (1). */
function bocht({ van, macht }: { van: number; macht: number }, eind: number): Punt[] {
  return Array.from({ length: STAPPEN + 1 }, (_, i): Punt => {
    const hoek = (i / STAPPEN) * (Math.PI / 2);
    return [HALF * Math.max(0, Math.cos(hoek)) ** (2 / macht), van + (eind - van) * Math.sin(hoek) ** (2 / macht)];
  });
}
const gespiegeld = (punten: readonly Punt[]) => punten.map(([x, z]): Punt => [-x, z]).reverse();

/** Langs het boord van stuurboord om de boeg heen naar bakboord, vanaf `van` naar voren. */
export function boegrand(van: number): Punt[] {
  const kant: Punt[] = [[HALF, van], ...bocht(BOEG, VOOR)];
  return [...kant, ...gespiegeld(kant).slice(1)];
}

/** Hetzelfde achterom, van bakboord naar stuurboord. */
export function hekrand(van: number): Punt[] {
  const kant: Punt[] = [[HALF, van], ...bocht(HEK, ACHTER)];
  return [...kant, ...gespiegeld(kant).slice(1)].reverse();
}

/** De hele omtrek ter hoogte van het gangboord, rond. */
export const omtrek = (): Punt[] => [...boegrand(0), ...hekrand(0).slice(1)];
