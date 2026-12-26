import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats, Stand } from '../../wereld/typen';
import { HALF, LANG } from '../model/maten';
import { naarBus, naarWereld } from './ligging';

/** Zo ver blijf je van de buitenkant af. */
const LUCHT_M = 0.25;

export interface Bussen {
  /** De rijdende bus waar deze plek in is; null als dat er geen is. */
  rijdendeBij: (plek: Plaats) => Stand | null;
  /** Alle bussen; `binnen` zegt of je op deze plek in de bus of in zijn deur staat. */
  alle: () => readonly { stand: Stand; binnen: (plek: Plaats) => boolean }[];
}

/** Botst iemand buiten tegen een bus? Dan blijft hij staan, en staat hij erin, dan komt hij er aan de dichtste kant weer uit. */
function houdBuiten(bussen: Bussen, van: Plaats, na: Plaats): Plaats {
  for (const { stand, binnen } of bussen.alle()) {
    if (Math.abs(na.x - stand.x) + Math.abs(na.z - stand.z) > LANG * 2 || binnen(na) || binnen(van)) continue;
    const erin = ({ x, y, z }: Plaats) => Math.abs(x) < HALF + LUCHT_M && z > -LUCHT_M && z < LANG + LUCHT_M && y > -1 && y < 2.5;
    const [voor, plek] = [naarBus(stand, van), naarBus(stand, na)];
    if (!erin(plek)) continue;
    if (!erin(voor)) return van;
    const uit = HALF + LUCHT_M + 0.02;
    return naarWereld(stand, { ...plek, x: plek.x < 0 ? -uit : uit });
  }
  return na;
}

/**
 * De navigatie voor de speler, met een rijdende bus erbij. In een bus die rijdt lopen we over de vloer van de bus zelf, die op nul
 * stilstaat: zo hoeft de wereld niet elk beeld een vloer te verschuiven.
 */
export function maakBusnavigatie(buiten: RustigeNavigatie, bus: RustigeNavigatie, bussen: Bussen): RustigeNavigatie {
  const weg = (stand: Stand, route: Plaats[] | null) => route && route.map((punt) => naarWereld(stand, punt));
  return {
    ...buiten,
    vloerBij(plek) {
      const stand = bussen.rijdendeBij(plek);
      if (!stand) return buiten.vloerBij(plek);
      const vloer = bus.vloerBij(naarBus(stand, plek));
      return vloer && { ...vloer, hoogte: () => plek.y };
    },
    stap(van, dx, dz, straal) {
      const stand = bussen.rijdendeBij(van);
      if (!stand) return houdBuiten(bussen, van, buiten.stap(van, dx, dz, straal));
      const [s, c] = [Math.sin(stand.hoek), Math.cos(stand.hoek)];
      return naarWereld(stand, bus.stap(naarBus(stand, van), c * dx + s * dz, c * dz - s * dx, straal));
    },
    route(van, naar, wensen) {
      const stand = bussen.rijdendeBij(van);
      if (!stand) return buiten.route(van, naar, wensen);
      return bussen.rijdendeBij(naar) ? weg(stand, bus.route(naarBus(stand, van), naarBus(stand, naar), wensen)) : null;
    },
    async vraagRoute(van, naar, wensen) {
      return bussen.rijdendeBij(van) ? this.route(van, naar, wensen) : buiten.vraagRoute(van, naar, wensen);
    },
    trapBij: (plek) => (bussen.rijdendeBij(plek) ? null : buiten.trapBij(plek)),
  };
}
