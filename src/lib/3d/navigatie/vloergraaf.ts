import type { Plaats } from '../wereld/typen';
import type { Cellen, Vloerdeel } from './cellen';
import type { Buur, Looppunt, Looppunten } from './looppunten';
import { maakRij } from './rij';
import { tegenPoort } from './vloeren/poort';
import type { Werk } from './werk';

/** Plek waar je van de ene vloer op de andere komt. */
export interface Overgang extends Plaats {
  naar: Vloerdeel;
  /** Waar je vandaan stapt. */
  van: Plaats;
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

/** Een lange gedeelde rand telt als meer overgangen, een per zoveel vakken. */
const TROS_VAKKEN = 8;

/** Onthoudt de overgangen, behalve als er onder het zoeken iets veranderde: dan kloppen ze straks misschien niet meer. */
function* overgangenVan(cellen: Cellen<Looppunt>, punten: Looppunten, deel: Vloerdeel): Werk<readonly Overgang[]> {
  if (deel.overgangen) return deel.overgangen as readonly Overgang[];
  const { editie } = deel;
  const gevonden = yield* zoekOvergangen(cellen, punten, deel);
  if (editie === deel.editie) deel.overgangen = gevonden;
  return gevonden;
}

/** Een roltrap brengt je maar naar één kant, en door de meeste poortjes mag je er maar één op. */
const verkeerdeKant = ({ vloer }: Vloerdeel, van: Plaats, naar: Overgang) =>
  (vloer.stroom !== undefined && (naar.x - van.x) * vloer.stroom[0] + (naar.z - van.z) * vloer.stroom[1] < 0)
  || tegenPoort(vloer, van, naar) || tegenPoort(naar.deur?.vloer, naar.van, naar);

export type Kosten = (deel: Vloerdeel) => number;

interface Kans {
  punt: Looppunt;
  buur: Buur;
}

/** Waar je echt over kunt, het dichtst bij het midden. Lukt dat alleen langs een deur, dan ook langs elke andere deur die kan. */
function* kiesOvergangen(tros: Kans[], kan: Looppunten['kan']): Werk<Overgang[]> {
  const x = tros.reduce((som, { buur }) => som + buur.naar.x, 0) / tros.length;
  const z = tros.reduce((som, { buur }) => som + buur.naar.z, 0) / tros.length;
  const ver = ({ buur: { naar } }: Kans) => (naar.x - x) ** 2 + (naar.z - z) ** 2;
  const perDeur = new Map<Vloerdeel, Overgang>();
  for (const { punt, buur } of tros.sort((a, b) => ver(a) - ver(b))) {
    yield;
    if (!kan(punt, buur)) continue;
    const { naar, extra, deur } = buur;
    const overgang = { naar: naar.deel, van: punt, extra, deur, x: naar.x, y: naar.y, z: naar.z };
    if (!deur) return [overgang];
    if (!perDeur.has(deur)) perDeur.set(deur, overgang);
  }
  return [...perDeur.values()];
}

/** Alleen waar je echt van de ene op de andere vloer kunt stappen, niet waar ze toevallig vlak bij elkaar liggen. */
function* zoekOvergangen(cellen: Cellen<Looppunt>, punten: Looppunten, deel: Vloerdeel): Werk<Overgang[]> {
  const trossen = new Map<Vloerdeel, Map<string, Kans[]>>();
  for (const { ix, iz } of deel.vakken) {
    if ((cellen.bij(ix, iz)?.delen.length ?? 0) < 2) continue;
    yield;
    const plek = `${Math.floor(ix / TROS_VAKKEN)}/${Math.floor(iz / TROS_VAKKEN)}`;
    for (const punt of punten.bij(ix, iz)) {
      if (punt.deel !== deel) continue;
      for (const buur of punten.buren(punt)) {
        if (buur.naar.deel === deel) continue;
        const perPlek = trossen.get(buur.naar.deel) ?? new Map<string, Kans[]>();
        trossen.set(buur.naar.deel, perPlek);
        const tros = perPlek.get(plek);
        if (tros) tros.push({ punt, buur });
        else perPlek.set(plek, [{ punt, buur }]);
      }
    }
  }
  const uit: Overgang[] = [];
  for (const perPlek of trossen.values()) for (const tros of perPlek.values()) uit.push(...(yield* kiesOvergangen(tros, punten.kan)));
  return uit;
}

/**
 * Grove kaart van welke vloeren aan elkaar grenzen. Een station heeft er een paar honderd, dus zo weten we in een oogwenk
 * over welke vloeren de weg loopt, en ook dat er geen weg is.
 */
export function maakVloergraaf(cellen: Cellen<Looppunt>, punten: Looppunten) {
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
      const overgangen = yield* overgangenVan(cellen, punten, deel);
      yield;
      for (const overgang of overgangen) {
        const totaal = meters + lopen(overgang) + overgang.extra;
        if (totaal >= (besteBij.get(overgang) ?? Infinity) || kosten(overgang.naar) === Infinity) continue;
        if ((overgang.deur && kosten(overgang.deur) === Infinity) || verkeerdeKant(deel, plek, overgang)) continue;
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

/** Zoekt in rustige momenten alvast uit hoe vloeren aansluiten en waar je in de hal kunt lopen. Zo is ook de eerste route er snel. */
export function* zoekVooruit(cellen: Cellen<Looppunt>, punten: Looppunten): Werk<void> {
  for (const deel of [...cellen.vloeren]) yield* overgangenVan(cellen, punten, deel);
  for (const deel of [...cellen.vloeren].filter(({ vloer }) => vloer.soort === 'hal')) {
    for (const { ix, iz } of deel.vakken) {
      for (const punt of punten.bij(ix, iz)) {
        for (const buur of punten.buren(punt)) {
          if (buur.kan === null) yield;
          punten.kan(punt, buur);
        }
      }
    }
  }
}
