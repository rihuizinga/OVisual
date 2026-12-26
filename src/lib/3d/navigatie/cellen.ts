import type { Hindernis, Vloer } from '../wereld/typen';
import { inRand, naarRand, type Rand } from './rand';
import { sleutel, vakkenVan, type Randwerk } from './vakken';

/** Zo ver om een vloer heen verandert er iets aan wat ernaast ligt. */
const INVLOED = 2;

export interface Vloerdeel {
  vloer: Vloer;
  vlak: Rand;
  gaten: Rand[];
  isTrein: boolean;
  isDeur: boolean;
  vakken: readonly { ix: number; iz: number }[];
  /** Waar deze vloer aan andere grenst; null zolang niemand erom vroeg. */
  overgangen: readonly unknown[] | null;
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
  delen: Vloerdeel[];
  /** Bij de vloer met dezelfde plek in `delen`: null als het vak er helemaal binnen ligt. */
  rand: (Randwerk | null)[];
  hindernissen: Hindernisdeel[];
  /** Ook alle buurvakken zijn vol en vrij: dan hoeven we niets te meten. Null: nog niet uitgezocht. */
  ruim: boolean | null;
  /** Looppunten in dit vak; null zolang niemand erom vroeg. */
  knopen: K[] | null;
}

export interface Cellen<K> {
  bij: (ix: number, iz: number) => Cel<K> | undefined;
  /** `inTrein`: ook een trap of gang in de trein is van buiten alleen via een deur bereikbaar. */
  voegVloerToe: (vloer: Vloer, inTrein: boolean) => () => void;
  voegHindernisToe: (hindernis: Hindernis) => () => void;
  isRuim: (cel: Cel<K>) => boolean;
}

/** Of een plek in dit vak op de zoveelste vloer van het vak ligt. */
export function ligtOp<K>({ delen, rand }: Cel<K>, welke: number, x: number, z: number): boolean {
  const werk = rand[welke];
  if (werk === null) return true;
  if (!werk || (werk.omtrek && !inRand(delen[welke]!.vlak, x, z))) return false;
  return !werk.gaten.some((gat) => inRand(gat, x, z));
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
        for (const deel of cel.delen) deel.overgangen = null;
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

/** Alles waar je op en tegenaan kunt lopen, vindbaar per vak. */
export function maakCellen<K extends { buren: unknown }>(): Cellen<K> {
  const cellen = new Map<number, Cel<K>>();
  /** Heeft iemand al iets gevraagd? Zolang dat niet zo is, valt er niets te vergeten. */
  let gebruikt = false;
  const bij = (ix: number, iz: number) => cellen.get(sleutel(ix, iz));

  const vergeet = (vakken: readonly { ix: number; iz: number }[]) => {
    if (gebruikt) vergeetRond(cellen, vakken);
  };

  function celVoor(ix: number, iz: number): Cel<K> {
    const cel = bij(ix, iz) ?? { ix, iz, delen: [], rand: [], hindernissen: [], ruim: null, knopen: null };
    cellen.set(sleutel(ix, iz), cel);
    return cel;
  }

  const ruimOp = ({ ix, iz, delen, hindernissen }: Cel<K>) => {
    if (delen.length + hindernissen.length === 0) cellen.delete(sleutel(ix, iz));
  };

  return {
    bij,
    voegVloerToe(vloer, inTrein) {
      const [vlak, gaten] = [naarRand(vloer.vlak), (vloer.gaten ?? []).map(naarRand)];
      const vakken = vakkenVan(vlak, gaten);
      const isDeur = vloer.soort === 'deur';
      const soort = { isTrein: inTrein && !isDeur, isDeur };
      const deel: Vloerdeel = { vloer, vlak, gaten, ...soort, vakken, overgangen: null };
      for (const { ix, iz, rand } of vakken) {
        const cel = celVoor(ix, iz);
        cel.delen.push(deel);
        cel.rand.push(rand);
      }
      vergeet(vakken);
      return () => {
        vergeet(vakken);
        for (const { ix, iz } of vakken) {
          const cel = bij(ix, iz)!;
          const plek = cel.delen.indexOf(deel);
          cel.delen.splice(plek, 1);
          cel.rand.splice(plek, 1);
          ruimOp(cel);
        }
      };
    },
    voegHindernisToe(hindernis) {
      const deel = { hindernis, vlak: naarRand(hindernis.vlak) };
      const vakken = vakkenVan(deel.vlak, []);
      for (const { ix, iz } of vakken) celVoor(ix, iz).hindernissen.push(deel);
      vergeet(vakken);
      return () => {
        vergeet(vakken);
        for (const { ix, iz } of vakken) {
          const cel = bij(ix, iz)!;
          cel.hindernissen.splice(cel.hindernissen.indexOf(deel), 1);
          ruimOp(cel);
        }
      };
    },
    isRuim(cel) {
      gebruikt = true;
      return (cel.ruim ??= isRuimRond(cel, bij));
    },
  };
}
