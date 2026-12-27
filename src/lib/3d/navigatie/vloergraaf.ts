import type { Plaats } from '../wereld/typen';
import type { Cellen, Vloerdeel } from './cellen';
import type { Buur, Looppunt, Looppunten } from './looppunten';
import { maakRij } from './rij';
import { isOpenGrond } from './vloeren/open';
import { tegenPoort } from './vloeren/poort';
import type { Werk } from './werk';
import { OPZIJ_EXTRA_M } from './zoektocht';

/** Plek waar je van de ene vloer op de andere komt. */
export interface Overgang extends Plaats {
  naar: Vloerdeel;
  /** Waar je vandaan stapt, en waar je dan staat. */
  van: Looppunt;
  op: Looppunt;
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

/** In welk stuk van zijn vloer een punt ligt; zolang de vloer niet verdeeld is, is het er één. */
type Stukvraag = (punt: Looppunt) => number;

/** Een lange gedeelde rand telt als meer overgangen, een per zoveel vakken. */
const TROS_VAKKEN = 8;

/** Onthoudt de overgangen, behalve als er onder het zoeken iets veranderde: dan kloppen ze straks misschien niet meer. */
function* overgangenVan(cellen: Cellen<Looppunt>, punten: Looppunten, deel: Vloerdeel, stukVan: Stukvraag): Werk<readonly Overgang[]> {
  if (deel.overgangen) return deel.overgangen as readonly Overgang[];
  const { editie } = deel;
  const gevonden = yield* zoekOvergangen(cellen, punten, deel, stukVan, punten.kan);
  if (editie === deel.editie) deel.overgangen = gevonden;
  punten.ruimBuren(deel);
  return gevonden;
}

type Kanvraag = Looppunten['kan'];
export interface Rolwens { kan: Kanvraag; smal: ReadonlySet<Plaats> }
/** De overgangen voor een rolstoel, bij de gewone overgangen van dezelfde vloer. Vergeten we die, dan vervallen deze ook. */
type Roloverzicht = WeakMap<readonly Overgang[], readonly Overgang[]>;

/** Een stoeprand telt voor een rolstoel niet; een verlaging een eindje verderop wel. */
function* metRolstoel(
  bekend: Roloverzicht, cellen: Cellen<Looppunt>, punten: Looppunten, deel: Vloerdeel, stukVan: Stukvraag, past: Kanvraag,
): Werk<readonly Overgang[]> {
  const gewoon = yield* overgangenVan(cellen, punten, deel, stukVan);
  const al = bekend.get(gewoon);
  if (al) return al;
  const { editie } = deel;
  const kan: Kanvraag = (punt, buur) => punten.kan(punt, buur) && past(punt, buur);
  const gevonden = gewoon.length > 0 ? yield* zoekOvergangen(cellen, punten, deel, stukVan, kan) : gewoon;
  if (editie === deel.editie) bekend.set(gewoon, gevonden);
  punten.ruimBuren(deel);
  return gevonden;
}

/** Een roltrap brengt je maar naar één kant, en door de meeste poortjes mag je er maar één op. */
const verkeerdeKant = ({ vloer }: Vloerdeel, van: Plaats, naar: Overgang) =>
  (vloer.stroom !== undefined && vloer.soort !== 'deur' && (naar.x - van.x) * vloer.stroom[0] + (naar.z - van.z) * vloer.stroom[1] < 0)
  || tegenPoort(vloer, van, naar) || tegenPoort(naar.deur?.vloer, naar.van, naar);

/** Hoe zwaar een meter op deze vloer telt; bij een lift geldt dat ook voor het wachten. Infinity is verboden. */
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
  let opzij: Overgang | null = null;
  for (const { punt, buur } of tros.sort((a, b) => ver(a) - ver(b))) {
    yield;
    if (!kan(punt, buur)) continue;
    const { naar, extra, deur } = buur;
    const overgang = { naar: naar.deel, van: punt, op: naar, extra, deur, x: naar.x, y: naar.y, z: naar.z };
    if (buur.opzij) opzij ??= { ...overgang, extra: extra + OPZIJ_EXTRA_M };
    else if (!deur) return [overgang];
    if (deur && !perDeur.has(deur)) perDeur.set(deur, overgang);
  }
  return opzij ? [...perDeur.values(), opzij] : [...perDeur.values()];
}

/** Alleen waar je echt van de ene op de andere vloer kunt stappen, niet waar ze toevallig vlak bij elkaar liggen. */
function* zoekOvergangen(
  cellen: Cellen<Looppunt>, punten: Looppunten, deel: Vloerdeel, stukVan: Stukvraag, kan: Kanvraag,
): Werk<Overgang[]> {
  const trossen = new Map<Vloerdeel, Map<string, Kans[]>>();
  for (const { ix, iz } of deel.vakken) {
    if ((cellen.bij(ix, iz)?.delen.length ?? 0) < 2) continue;
    yield;
    const plek = `${Math.floor(ix / TROS_VAKKEN)}/${Math.floor(iz / TROS_VAKKEN)}`;
    for (const punt of punten.bij(ix, iz)) {
      if (punt.deel !== deel) continue;
      for (const buur of punten.buren(punt)) {
        if (buur.naar.deel === deel || isOpenGrond(buur.naar.deel)) continue;
        const perPlek = trossen.get(buur.naar.deel) ?? new Map<string, Kans[]>();
        trossen.set(buur.naar.deel, perPlek);
        // Aan weerskanten van een hek is het een andere overgang, ook al ligt die vlakbij.
        const waar = `${plek}/${stukVan(punt)}/${stukVan(buur.naar)}`;
        const tros = perPlek.get(waar);
        if (tros) tros.push({ punt, buur });
        else perPlek.set(waar, [{ punt, buur }]);
      }
    }
  }
  const uit: Overgang[] = [];
  for (const perPlek of trossen.values()) for (const tros of perPlek.values()) uit.push(...(yield* kiesOvergangen(tros, kan)));
  return uit;
}

/** Per vloer: in welk stuk elk punt ligt. Klopt niet meer zodra er iets aan de vloer verandert. */
type Stukken = WeakMap<Vloerdeel, { editie: number; stuk: Map<Looppunt, number> }>;

/**
 * Een hal met een hek erdoor is voor de grove kaart één vloer, maar je kunt er niet overal heen. Zo'n vloer verdelen we in
 * stukken waar je wel overal komt. Dat doen we pas als een route erop stukloopt: dan is bijna alles er al gemeten.
 */
function* verdeel(cellen: Cellen<Looppunt>, stukken: Stukken, punten: Looppunten, deel: Vloerdeel): Werk<void> {
  const { editie } = deel;
  if (stukken.get(deel)?.editie === editie) return;
  const stuk = new Map<Looppunt, number>();
  for (const { ix, iz } of deel.vakken) {
    for (const begin of punten.bij(ix, iz)) {
      if (begin.deel !== deel || stuk.has(begin)) continue;
      const nummer = stuk.size;
      stuk.set(begin, nummer);
      const rij = [begin];
      for (let punt = rij.pop(); punt; punt = rij.pop()) {
        yield;
        for (const buur of punten.buren(punt)) {
          if (buur.naar.deel !== deel || stuk.has(buur.naar) || !punten.kan(punt, buur)) continue;
          stuk.set(buur.naar, nummer);
          rij.push(buur.naar);
        }
      }
    }
  }
  punten.ruimBuren(deel);
  if (editie !== deel.editie) return;
  stukken.set(deel, { editie, stuk });
  // Overgangen van en naar deze vloer kiezen we opnieuw, nu per stuk.
  for (const ander of cellen.vloeren) {
    if (ander === deel || (ander.overgangen as readonly Overgang[] | null)?.some(({ naar }) => naar === deel)) ander.overgangen = null;
  }
}

function stukIn(stukken: Stukken, punt: Looppunt): number {
  const bekend = stukken.get(punt.deel);
  return bekend?.editie === punt.deel.editie ? (bekend.stuk.get(punt) ?? 0) : 0;
}

/**
 * Grove kaart van welke vloeren aan elkaar grenzen. Een station heeft er een paar honderd, dus zo weten we in een oogwenk
 * over welke vloeren de weg loopt, en ook dat er geen weg is. Open grond doet hier niet aan mee.
 */
export function maakVloergraaf(cellen: Cellen<Looppunt>, punten: Looppunten) {
  const stukken: Stukken = new WeakMap();
  const stukVan: Stukvraag = (punt) => stukIn(stukken, punt);

  const rollend: Roloverzicht = new WeakMap();

  /**
   * Kortste reeks vloeren van begin naar eind (Dijkstra over de overgangen). `kosten`: Infinity is verboden.
   * `rolstoel.kan`: waar hij over een rand kan; geef steeds dezelfde functie, want we onthouden het antwoord. `smal`: deze niet.
   */
  function* zoekVloeren(van: Looppunt, naar: Looppunt, kosten: Kosten, rolstoel: Rolwens | null = null): Werk<Etappe[] | null> {
    interface Stand { deel: Vloerdeel; plek: Plaats; punt: Looppunt; meters: number; vorige: Stand | null }
    const eind = naar.deel;
    const rij = maakRij<Stand>();
    const zet = (stand: Stand) => rij.voegToe(stand, stand.meters + Math.hypot(stand.plek.x - naar.x, stand.plek.z - naar.z));
    zet({ deel: van.deel, plek: van, punt: van, meters: 0, vorige: null });
    const besteBij = new Map<Plaats, number>();
    let beste: Stand | null = null;
    while (!rij.leeg()) {
      const stand = rij.neem();
      const { deel, plek, punt, meters } = stand;
      if (plek === naar) {
        beste = stand;
        break;
      }
      if (meters > (besteBij.get(plek) ?? Infinity)) continue;
      const factor = kosten(deel);
      const lopen = ({ x, z }: Plaats) => Math.hypot(x - plek.x, z - plek.z) * factor;
      if (deel === eind && stukVan(punt) === stukVan(naar)) {
        zet({ deel, plek: naar, punt: naar, meters: meters + lopen(naar), vorige: stand });
      }
      const overgangen = yield* rolstoel
        ? metRolstoel(rollend, cellen, punten, deel, stukVan, rolstoel.kan)
        : overgangenVan(cellen, punten, deel, stukVan);
      yield;
      for (const overgang of overgangen) {
        if (rolstoel?.smal.has(overgang)) continue;
        const wachten = overgang.naar.vloer.soort === 'lift' ? overgang.extra * kosten(overgang.naar) : overgang.extra;
        const totaal = meters + lopen(overgang) + wachten;
        if (totaal >= (besteBij.get(overgang) ?? Infinity) || kosten(overgang.naar) === Infinity) continue;
        if ((overgang.deur && kosten(overgang.deur) === Infinity) || verkeerdeKant(deel, plek, overgang)) continue;
        if (stukVan(punt) !== stukVan(overgang.van)) continue;
        besteBij.set(overgang, totaal);
        zet({ deel: overgang.naar, plek: overgang, punt: overgang.op, meters: totaal, vorige: stand });
      }
    }
    if (!beste) return null;
    const totaal = beste.meters;
    const uit: Etappe[] = [];
    for (let stand: Stand = beste; stand.vorige; stand = stand.vorige) {
      uit.unshift({ deel: stand.vorige.deel, uit: stand.plek, rest: totaal - stand.meters });
    }
    return uit;
  }

  return { zoekVloeren, stukVan, verdeel: (deel: Vloerdeel) => verdeel(cellen, stukken, punten, deel) };
}

/**
 * Zoekt in rustige momenten alvast uit hoe vloeren aansluiten en waar je in de trein en de hal kunt lopen.
 * Zo is ook de eerste route er snel. Zonder `ookBinnen` blijft het bij de aansluitingen; dat scheelt de helft aan geheugen.
 */
export function* zoekVooruit(cellen: Cellen<Looppunt>, punten: Looppunten, stukVan: Stukvraag, ookBinnen = true): Werk<void> {
  for (const deel of [...cellen.vloeren].filter((een) => !isOpenGrond(een))) yield* overgangenVan(cellen, punten, deel, stukVan);
  if (!ookBinnen) return;
  // Eerst de trein: die staat er maar even, en daar wil iedereen tegelijk naar binnen.
  const treinen = [...cellen.vloeren].filter(({ inTrein }) => inTrein);
  const hallen = [...cellen.vloeren].filter(({ vloer }) => vloer.soort === 'hal');
  for (const deel of [...treinen, ...hallen]) {
    for (const { ix, iz } of deel.vakken) {
      for (const punt of punten.bij(ix, iz)) {
        for (const buur of punten.buren(punt)) {
          if (buur.kan === null) yield;
          punten.kan(punt, buur);
        }
      }
    }
    punten.ruimBuren(deel);
  }
}
