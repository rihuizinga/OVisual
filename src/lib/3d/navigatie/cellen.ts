import type { Hindernis, Vloer } from '../wereld/typen';
import { inZijden, naarRand, type Rand } from './rand';
import { sleutel, vakkenVan, type Randwerk } from './vakken';

/** Zo ver om een vloer heen verandert er iets aan wat ernaast ligt. */
const INVLOED = 2;

export interface Vloerdeel {
  vloer: Vloer;
  vlak: Rand;
  gaten: Rand[];
  isTrein: boolean;
  /** Hoort bij een trein, ook als het een deur is. */
  inTrein: boolean;
  isDeur: boolean;
  vakken: readonly { ix: number; iz: number }[];
  /** Waar deze vloer aan andere grenst; null zolang niemand erom vroeg. */
  overgangen: readonly unknown[] | null;
  /** Gaat omhoog als er hier iets verandert. */
  editie: number;
}

/** Liftvloeren met dezelfde naam op een andere verdieping: `lift:3:0` en `lift:3:1`. */
export const liftNaam = (id: string): string => id.slice(0, id.lastIndexOf(':'));

export interface Hindernisdeel {
  hindernis: Hindernis;
  vlak: Rand;
}

export interface Cel<K> {
  ix: number;
  iz: number;
  delen: readonly Vloerdeel[];
  /** Bij de vloer met dezelfde plek in `delen`: null als het vak er helemaal binnen ligt. */
  rand: readonly (Randwerk | null)[];
  hindernissen: readonly Hindernisdeel[];
  /** Ook alle buurvakken zijn vol en vrij: dan hoeven we niets te meten. Null: nog niet uitgezocht. */
  ruim: boolean | null;
  /** Wat er in dit vak en de acht eromheen ligt. Null: nog niet uitgezocht. */
  rondom: Rondom | null;
  /** Looppunten in dit vak; null zolang niemand erom vroeg. */
  knopen: K[] | null;
}

export interface Rondom {
  /** Vloeren die hier overal doorlopen: daar is geen rand in de buurt. */
  vol: readonly Vloerdeel[];
  /** Staat er nergens iets in de weg? */
  kaal: boolean;
  /** Ligt er in dit vak zelf een deur die dicht kan? */
  deur: boolean;
}

export interface Cellen<K> {
  /** Alle vloeren die er nu liggen. */
  vloeren: ReadonlySet<Vloerdeel>;
  bij: (ix: number, iz: number) => Cel<K> | undefined;
  /** `inTrein`: ook een trap of gang in de trein is van buiten alleen via een deur bereikbaar. */
  voegVloerToe: (vloer: Vloer, inTrein: boolean) => () => void;
  voegHindernisToe: (hindernis: Hindernis) => () => void;
  isRuim: (cel: Cel<K>) => boolean;
  /** Zo hoeven we midden op een lang perron niet bij elke stap opnieuw rond te kijken. */
  rondom: (cel: Cel<K>) => Rondom;
}

/** Of een plek in dit vak op de zoveelste vloer van het vak ligt. */
export function ligtOp<K>({ rand }: Cel<K>, welke: number, x: number, z: number): boolean {
  const werk = rand[welke];
  if (werk === null) return true;
  if (!werk || (werk.omtrek && !inZijden(werk.omtrek, x, z))) return false;
  return !werk.gaten.some((gat) => inZijden(gat, x, z));
}

/** Vergeet wat we rond deze vakken hadden uitgezocht; de rest van de wereld blijft bekend. */
function vergeetRond<K extends { buren: unknown }>(cellen: Map<number, Cel<K>>, vakken: Iterable<{ ix: number; iz: number }>): void {
  const gedaan = new Set<number>();
  for (const { ix, iz } of vakken) {
    for (let dx = -INVLOED - 1; dx <= INVLOED + 1; dx++) {
      for (let dz = -INVLOED - 1; dz <= INVLOED + 1; dz++) {
        const plek = sleutel(ix + dx, iz + dz);
        const rand = Math.max(Math.abs(dx), Math.abs(dz)) > INVLOED;
        if (gedaan.has(plek)) continue;
        const cel = cellen.get(plek);
        if (!cel) continue;
        if (rand) {
          for (const knoop of cel.knopen ?? []) knoop.buren = null;
          continue;
        }
        gedaan.add(plek);
        cel.ruim = null;
        cel.rondom = null;
        for (const deel of cel.delen) {
          deel.overgangen = null;
          deel.editie++;
        }
        cel.knopen = null;
      }
    }
  }
}

function isRuimRond<K>({ ix, iz, delen }: Cel<K>, bij: Cellen<K>['bij']): boolean {
  if (delen.length !== 1) return false;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const buur = bij(ix + dx, iz + dz);
      if (buur?.delen.length !== 1 || buur.delen[0] !== delen[0] || buur.rand[0] !== null || buur.hindernissen.length > 0) return false;
    }
  }
  return true;
}

function kijkRondom<K>({ ix, iz, delen, rand }: Cel<K>, bij: Cellen<K>['bij']): Rondom {
  let vol = delen.filter((_, i) => rand[i] === null);
  let kaal = true;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const buur = bij(ix + dx, iz + dz);
      vol = vol.filter((deel) => buur?.rand[buur.delen.indexOf(deel)] === null);
      if (buur && buur.hindernissen.length > 0) kaal = false;
    }
  }
  return { vol, kaal, deur: delen.some(({ isDeur, vloer }) => isDeur && vloer.open !== undefined) };
}

/** Lijstjes per vak vervangen we met `concat`: `push` en `...` houden in elk vak ruimte vrij voor zeventien vloeren. */
const GEEN: readonly never[] = [];
const zonder = <T>(lijst: readonly T[], plek: number): readonly T[] => lijst.filter((_, i) => i !== plek);

function ruimOp<K>(cellen: Map<number, Cel<K>>, { ix, iz, delen, hindernissen }: Cel<K>): void {
  if (delen.length + hindernissen.length === 0) cellen.delete(sleutel(ix, iz));
}

function zoekOfMaak<K>(cellen: Map<number, Cel<K>>, ix: number, iz: number): Cel<K> {
  const leeg = { delen: GEEN, rand: GEEN, hindernissen: GEEN, ruim: null, rondom: null, knopen: null };
  const cel: Cel<K> = cellen.get(sleutel(ix, iz)) ?? { ix, iz, ...leeg };
  if (cel.delen === GEEN && cel.hindernissen === GEEN) cellen.set(sleutel(ix, iz), cel);
  return cel;
}

function maakDeel(vloer: Vloer, inTrein: boolean) {
  const [vlak, gaten] = [naarRand(vloer.vlak), (vloer.gaten ?? []).map(naarRand)];
  const vakken = vakkenVan(vlak, gaten);
  const isDeur = vloer.soort === 'deur';
  const soort = { isTrein: inTrein && !isDeur, inTrein, isDeur };
  const deel: Vloerdeel = { vloer, vlak, gaten, ...soort, vakken, overgangen: null, editie: 0 };
  return { deel, vakken };
}

/** Alles waar je op en tegenaan kunt lopen, vindbaar per vak. */
export function maakCellen<K extends { buren: unknown }>(): Cellen<K> {
  const cellen = new Map<number, Cel<K>>();
  /** Heeft iemand al iets gevraagd? Zolang dat niet zo is, valt er niets te vergeten. */
  let gebruikt = false;
  const bij = (ix: number, iz: number) => cellen.get(sleutel(ix, iz));

  const vergeet = (vakken: readonly { ix: number; iz: number }[]) => {
    if (gebruikt) vergeetRond(cellen, vakken);
  };

  const celVoor = (ix: number, iz: number) => zoekOfMaak(cellen, ix, iz);
  const vloeren = new Set<Vloerdeel>();

  return {
    bij,
    vloeren,
    voegVloerToe(vloer, inTrein) {
      const { deel, vakken } = maakDeel(vloer, inTrein);
      vloeren.add(deel);
      for (const { ix, iz, rand } of vakken) {
        const cel = celVoor(ix, iz);
        cel.delen = cel.delen.concat(deel);
        cel.rand = cel.rand.concat(rand);
      }
      vergeet(vakken);
      return () => {
        vloeren.delete(deel);
        vergeet(vakken);
        for (const { ix, iz } of vakken) {
          const cel = bij(ix, iz)!;
          const plek = cel.delen.indexOf(deel);
          cel.delen = zonder(cel.delen, plek);
          cel.rand = zonder(cel.rand, plek);
          ruimOp(cellen, cel);
        }
      };
    },
    voegHindernisToe(hindernis) {
      const deel = { hindernis, vlak: naarRand(hindernis.vlak) };
      const vakken = vakkenVan(deel.vlak, []);
      for (const { ix, iz } of vakken) {
        const cel = celVoor(ix, iz);
        cel.hindernissen = cel.hindernissen.concat(deel);
      }
      vergeet(vakken);
      return () => {
        vergeet(vakken);
        for (const { ix, iz } of vakken) {
          const cel = bij(ix, iz)!;
          cel.hindernissen = zonder(cel.hindernissen, cel.hindernissen.indexOf(deel));
          ruimOp(cellen, cel);
        }
      };
    },
    isRuim(cel) {
      gebruikt = true;
      return (cel.ruim ??= isRuimRond(cel, bij));
    },
    rondom(cel) {
      gebruikt = true;
      return (cel.rondom ??= kijkRondom(cel, bij));
    },
  };
}
