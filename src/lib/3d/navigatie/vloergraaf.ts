import type { Plaats } from '../wereld/typen';
import type { Cellen, Vloerdeel } from './cellen';
import type { Looppunt, Looppunten } from './looppunten';
import { maakRij } from './rij';
import type { Werk } from './werk';

/** Plek waar je van de ene vloer op de andere komt. */
export interface Overgang extends Plaats {
  naar: Vloerdeel;
  extra: number;
  /** Deur waar je onderweg langs komt; is die dicht, dan telt deze overgang niet. */
  deur: Vloerdeel | null;
}

export interface Etappe {
  deel: Vloerdeel;
  /** Waar je deze vloer weer verlaat; de laatste etappe eindigt bij het doel. */
  uit: Plaats;
  /** Meters vanaf `uit` tot het doel. */
  rest: number;
}

/** Een lange gedeelde rand telt als meer overgangen, een per zoveel meter. */
const TROS_M = 8;

export type Kosten = (deel: Vloerdeel) => number;

/**
 * Grove kaart van welke vloeren aan elkaar grenzen. Een station heeft er een paar honderd, dus zo weten we in een oogwenk
 * over welke vloeren de weg loopt, en ook dat er geen weg is.
 */
export function maakVloergraaf(cellen: Cellen<Looppunt>, punten: Looppunten) {
  /** Alleen waar je echt van de ene op de andere vloer kunt stappen, niet waar ze toevallig vlak bij elkaar liggen. */
  function* zoekOvergangen(deel: Vloerdeel): Werk<Overgang[]> {
    const trossen = new Map<Vloerdeel, Map<string, Overgang & { aantal: number }>>();
    for (const { ix, iz } of deel.vakken) {
      if (cellen.bij(ix, iz)!.delen.length < 2) continue;
      yield;
      for (const punt of punten.bij(ix, iz)) {
        if (punt.deel !== deel) continue;
        for (const { naar, extra, deur } of punten.buren(punt)) {
          if (naar.deel === deel) continue;
          const perPlek = trossen.get(naar.deel) ?? new Map<string, Overgang & { aantal: number }>();
          trossen.set(naar.deel, perPlek);
          const plek = `${Math.floor(ix / TROS_M)}/${Math.floor(iz / TROS_M)}/${deur?.vloer.id ?? ''}`;
          const tros = perPlek.get(plek) ?? { naar: naar.deel, extra, deur, x: 0, y: 0, z: 0, aantal: 0 };
          perPlek.set(plek, { ...tros, x: tros.x + naar.x, y: tros.y + naar.y, z: tros.z + naar.z, aantal: tros.aantal + 1 });
        }
      }
    }
    return [...trossen.values()].flatMap((perPlek) =>
      [...perPlek.values()].map(({ aantal, ...tros }) => ({ ...tros, x: tros.x / aantal, y: tros.y / aantal, z: tros.z / aantal })));
  }

  /** Kortste reeks vloeren van begin naar eind (Dijkstra over de overgangen). `kosten`: Infinity is verboden. */
  return function* zoekVloeren(
    van: Plaats, begin: Vloerdeel, naar: Plaats, eind: Vloerdeel, kosten: Kosten,
  ): Werk<Etappe[] | null> {
    interface Stand { deel: Vloerdeel; plek: Plaats; meters: number; vorige: Stand | null }
    const rij = maakRij<Stand>();
    const zet = (stand: Stand) => rij.voegToe(stand, stand.meters + Math.hypot(stand.plek.x - naar.x, stand.plek.z - naar.z));
    zet({ deel: begin, plek: van, meters: 0, vorige: null });
    const besteBij = new Map<Plaats, number>();
    let beste: Stand | null = null;
    while (!rij.leeg()) {
      const stand = rij.neem();
      const { deel, plek, meters } = stand;
      if (plek === naar) {
        beste = stand;
        break;
      }
      if (meters > (besteBij.get(plek) ?? Infinity)) continue;
      const factor = kosten(deel);
      const lopen = ({ x, z }: Plaats) => Math.hypot(x - plek.x, z - plek.z) * factor;
      if (deel === eind) zet({ deel, plek: naar, meters: meters + lopen(naar), vorige: stand });
      deel.overgangen ??= yield* zoekOvergangen(deel);
      yield;
      for (const overgang of deel.overgangen as Overgang[]) {
        const totaal = meters + lopen(overgang) + overgang.extra;
        if (totaal >= (besteBij.get(overgang) ?? Infinity) || kosten(overgang.naar) === Infinity) continue;
        if (overgang.deur && kosten(overgang.deur) === Infinity) continue;
        besteBij.set(overgang, totaal);
        zet({ deel: overgang.naar, plek: overgang, meters: totaal, vorige: stand });
      }
    }
    if (!beste) return null;
    const totaal = beste.meters;
    const uit: Etappe[] = [];
    for (let stand: Stand = beste; stand.vorige; stand = stand.vorige) {
      uit.unshift({ deel: stand.vorige.deel, uit: stand.plek, rest: totaal - stand.meters });
    }
    return uit;
  };
}
