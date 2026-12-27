import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Voertuigsoort } from '../soort/typen';
import { hoekIn, naarBus, naarWereld, type Rijstand } from './ligging';

/** Zo ver blijf je van de buitenkant af. */
const LUCHT_M = 0.25;

export interface Rijdend {
  stand: Rijstand;
  /** De vloer van deze soort, die op nul stilstaat. */
  vloer: RustigeNavigatie;
}
export interface Bussen {
  /** De rijdende bus waar deze plek in is; null als dat er geen is. */
  rijdendeBij: (plek: Plaats) => Rijdend | null;
  /** Alle bussen; `binnen` zegt of je op deze plek in de bus of in zijn deur staat. */
  alle: () => readonly { stand: Rijstand; soort: Voertuigsoort; binnen: (plek: Plaats) => boolean }[];
}

/** Botst iemand buiten tegen een bus? Dan blijft hij staan, en staat hij erin, dan komt hij er aan de dichtste kant weer uit. */
function houdBuiten(bussen: Bussen, van: Plaats, na: Plaats): Plaats {
  for (const { stand, soort: { half, lang }, binnen } of bussen.alle()) {
    if (Math.abs(na.x - stand.x) + Math.abs(na.z - stand.z) > lang * 2 || binnen(na) || binnen(van)) continue;
    const erin = ({ x, y, z }: Plaats) => Math.abs(x) < half + LUCHT_M && z > -LUCHT_M && z < lang + LUCHT_M && y > -1 && y < 2.5;
    const [voor, plek] = [naarBus(stand, van), naarBus(stand, na)];
    if (!erin(plek)) continue;
    if (!erin(voor)) return van;
    const uit = half + LUCHT_M + 0.02;
    return naarWereld(stand, { ...plek, x: plek.x < 0 ? -uit : uit });
  }
  return na;
}

/** Staat hier een bus of tram? Wie er zelf in zit, heeft er geen last van. */
const raakt = (bussen: Bussen, plek: Plaats, straal: number) => bussen.alle().some(({ stand, soort: { half, lang }, binnen }) => {
  if (Math.abs(plek.x - stand.x) + Math.abs(plek.z - stand.z) > lang * 2 || binnen(plek)) return false;
  const { x, y, z } = naarBus(stand, plek);
  return Math.abs(x) < half + straal && z > -straal && z < lang + straal && y > -1 && y < 2.5;
});

/**
 * De navigatie voor de speler, met een rijdende bus erbij. In een bus die rijdt lopen we over de vloer van de bus zelf, die op nul
 * stilstaat: zo hoeft de wereld niet elk beeld een vloer te verschuiven.
 */
export function maakBusnavigatie(buiten: RustigeNavigatie, bussen: Bussen): RustigeNavigatie {
  const weg = (stand: Rijstand, route: Plaats[] | null) => route && route.map((punt) => naarWereld(stand, punt));
  return {
    ...buiten,
    vloerBij(plek) {
      const rijdt = bussen.rijdendeBij(plek);
      if (!rijdt) return buiten.vloerBij(plek);
      const vloer = rijdt.vloer.vloerBij(naarBus(rijdt.stand, plek));
      return vloer && { ...vloer, hoogte: () => plek.y };
    },
    botst: (plek, straal) => raakt(bussen, plek, straal) || buiten.botst(plek, straal),
    stap(van, dx, dz, straal) {
      const rijdt = bussen.rijdendeBij(van);
      if (!rijdt) return houdBuiten(bussen, van, buiten.stap(van, dx, dz, straal));
      const { stand, vloer } = rijdt;
      const hier = naarBus(stand, van);
      const hoek = hoekIn(stand, hier.z);
      const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
      return naarWereld(stand, vloer.stap(hier, c * dx + s * dz, c * dz - s * dx, straal));
    },
    route(van, naar, wensen) {
      const rijdt = bussen.rijdendeBij(van);
      if (!rijdt) return buiten.route(van, naar, wensen);
      const { stand, vloer } = rijdt;
      return bussen.rijdendeBij(naar) ? weg(stand, vloer.route(naarBus(stand, van), naarBus(stand, naar), wensen)) : null;
    },
    async vraagRoute(van, naar, wensen) {
      return bussen.rijdendeBij(van) ? this.route(van, naar, wensen) : buiten.vraagRoute(van, naar, wensen);
    },
    trapBij: (plek) => (bussen.rijdendeBij(plek) ? null : buiten.trapBij(plek)),
  };
}
