import { maakNavigatie } from '../../navigatie';
import type { Navigatie, Plaats, Stand } from '../../wereld/typen';
import type { Bezetting, Loopdeel, TreinZitplek } from '../loopvlakken';
import type { Stoelplek, Vloervlak } from '../plan/typen';

/** Waar je in de trein loopt, zit en staat; in meters van de trein zelf, dus ook als hij rijdt. */
export interface Binnenkaart {
  navigatie: Pick<Navigatie, 'route' | 'vloerBij'>;
  stoelen: () => readonly TreinZitplek[];
  neem: (stoel: TreinZitplek) => void;
  geefTerug: (stoel: TreinZitplek) => void;
  /** Hoeken van de balkons: daar sta je bij een paal of tegen de wand, uit de loop. */
  staplekken: readonly Stand[];
}

export interface Binnenruimte {
  stoelen: readonly Stoelplek[];
  vloeren: readonly Vloervlak[];
  /** Vloeren, wanden en vrije stoelen in de meters van de trein. */
  lokaal: () => Loopdeel;
}

/** Houdt bij welke stoelen bezet zijn. */
export function maakStoelbeheer(begin: readonly number[]) {
  const stoelen = new Set(begin);
  const stand: Bezetting = { versie: 0, stoelen };
  return Object.assign(stand, {
    neem: (stoel: number) => void [stoelen.add(stoel), stand.versie++],
    geefTerug: (stoel: number) => void [stoelen.delete(stoel), stand.versie++],
  });
}
export type Stoelbeheer = ReturnType<typeof maakStoelbeheer>;

/** Zo ver van het windscherm en van het midden sta je. */
const [HOEK_M, OPZIJ_M] = [0.32, 0.78];
const PRECIES_M = 0.05;

function zoekStaplekken({ vloeren }: Binnenruimte, { stap, vloerBij }: Navigatie): Stand[] {
  return vloeren.filter(({ soort }) => soort === 'balkon').flatMap(({ van, tot, begin: vloer }) =>
    [van + HOEK_M, tot - HOEK_M].flatMap((x) => [-1, 1].flatMap((kant): Stand[] => {
      const midden: Plaats = { x: (van + tot) / 2, y: vloer, z: 0 };
      const z = kant * OPZIJ_M;
      const echt = stap(stap(midden, x - midden.x, 0), 0, z);
      const kan = Math.hypot(echt.x - x, echt.z - z) < PRECIES_M && vloerBij(echt)?.soort === 'trein';
      // Met je gezicht naar het midden.
      return kan ? [{ ...echt, hoek: Math.atan2(midden.x - x, z) }] : [];
    })));
}

export function maakBinnenkaart(ruimte: Binnenruimte, bezet: Stoelbeheer): Binnenkaart {
  const { vloeren, hindernissen } = ruimte.lokaal();
  // De deuren zijn dicht, en op het toilet is geen stoel.
  const navigatie = maakNavigatie({ vloeren: vloeren.filter(({ soort }) => soort !== 'deur'), hindernissen });
  const nummer = ({ x, y, z }: Plaats) => ruimte.stoelen.findIndex((s) => s.langs === x && s.hoogte === y && s.opzij === z);
  return {
    navigatie,
    stoelen: () => ruimte.lokaal().zitplekken,
    neem: (stoel) => bezet.neem(nummer(stoel)),
    geefTerug: (stoel) => bezet.geefTerug(nummer(stoel)),
    staplekken: zoekStaplekken(ruimte, navigatie),
  };
}
