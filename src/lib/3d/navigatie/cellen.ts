import type { Hindernis, Vloer } from '../wereld/typen';
import { inZijden, naarRand, type Rand } from './rand';
import { sleutel, vakkenVan, verbreed, type Randwerk, type Vak } from './vakken';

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
  /** Doe hierin alles wat tegelijk verandert; dat scheelt veel dubbel werk. */
  bundel: <T>(doe: () => T) => T;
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

type Vakken = readonly { ix: number; iz: number }[];

/** Vergeet wat we rond deze vakken hadden uitgezocht; de rest van de wereld blijft bekend. */
function vergeetRond<K extends { buren: unknown }>(cellen: Map<number, Cel<K>>, vakken: readonly Vakken[]): void {
  const eigen = new Set<number>();
  for (const lijst of vakken) for (const { ix, iz } of lijst) eigen.add(sleutel(ix, iz));
  const dichtbij = verbreed(eigen, INVLOED);
  for (const plek of dichtbij) {
    const cel = cellen.get(plek);
    if (!cel) continue;
    cel.ruim = null;
    cel.rondom = null;
    for (const deel of cel.delen) {
      deel.overgangen = null;
      deel.editie++;
    }
    cel.knopen = null;
  }
  // Wie er net buiten ligt, kent nog looppunten die we zojuist vergaten.
  for (const plek of verbreed(dichtbij, 1)) {
    if (!dichtbij.has(plek)) for (const knoop of cellen.get(plek)?.knopen ?? []) knoop.buren = null;
  }
}

/** Onthoudt wat er verandert. Verandert er veel tegelijk, dan vergeten we de omgeving in `bundel` pas aan het eind, in één keer. */
function maakVergeter<K extends { buren: unknown }>(cellen: Map<number, Cel<K>>) {
  /** Heeft iemand al iets gevraagd? Zolang dat niet zo is, valt er niets te vergeten. */
  let gebruikt = false;
  let gebundeld: Vakken[] | null = null;
  return {
    gebruik: () => void (gebruikt = true),
    vergeet(vakken: Vakken) {
      if (!gebruikt) return;
      if (gebundeld) gebundeld.push(vakken);
      else vergeetRond(cellen, [vakken]);
    },
    bundel<T>(doe: () => T): T {
      const lijst: Vakken[] = [];
      gebundeld = lijst;
      try {
        return doe();
      } finally {
        gebundeld = null;
        if (lijst.length > 0) vergeetRond(cellen, lijst);
      }
    },
  };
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
  // Bijna overal liggen alle vloeren hier vol: dan is het hetzelfde lijstje.
  let vol = rand.every((werk) => werk === null) ? delen : delen.filter((_, i) => rand[i] === null);
  let kaal = true;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const buur = bij(ix + dx, iz + dz);
      const ookVol = (deel: Vloerdeel) => buur?.rand[buur.delen.indexOf(deel)] === null;
      if (!vol.every(ookVol)) vol = vol.filter(ookVol);
      if (buur && buur.hindernissen.length > 0) kaal = false;
    }
  }
  return { vol, kaal, deur: delen.some(({ isDeur, vloer }) => isDeur && vloer.open !== undefined) };
}

/** Lijstjes per vak vervangen we met `concat`: `push` en `...` houden in elk vak ruimte vrij voor zeventien vloeren. */
const GEEN: readonly never[] = [];
const zonder = <T>(lijst: readonly T[], plek: number): readonly T[] => lijst.filter((_, i) => i !== plek);

/** Vakken met dezelfde vloeren delen één lijstje: naast elkaar is dat bijna altijd zo, en een stad heeft er tienduizenden. */
function maakAanvuller<T>(): (lijst: readonly T[], erbij: T) => readonly T[] {
  const gemaakt = new Map<readonly T[], Map<T, readonly T[]>>();
  return (lijst, erbij) => {
    const vervolg = gemaakt.get(lijst) ?? new Map<T, readonly T[]>();
    gemaakt.set(lijst, vervolg);
    const nieuw = vervolg.get(erbij) ?? lijst.concat([erbij]);
    vervolg.set(erbij, nieuw);
    return nieuw;
  };
}

/**
 * Legt een vloer in al zijn vakken en geeft die vakken terug. Staat apart: in `voegVloerToe` zouden de hulplijstjes blijven hangen
 * zolang de vloer er ligt.
 */
function legIn<K>(deel: Vloerdeel, vakken: readonly Vak[], celVoor: (ix: number, iz: number) => Cel<K>): Cel<K>[] {
  const [metDeel, metRand] = [maakAanvuller<Vloerdeel>(), maakAanvuller<Randwerk | null>()];
  return vakken.map(({ ix, iz, rand }) => {
    const cel = celVoor(ix, iz);
    cel.delen = metDeel(cel.delen, deel);
    cel.rand = metRand(cel.rand, rand);
    return cel;
  });
}

function ruimOp<K>(cellen: Map<number, Cel<K>>, { ix, iz, delen, hindernissen }: Cel<K>): void {
  if (delen.length + hindernissen.length === 0) cellen.delete(sleutel(ix, iz));
}

function zoekOfMaak<K>(cellen: Map<number, Cel<K>>, ix: number, iz: number): Cel<K> {
  const cel: Cel<K> = cellen.get(sleutel(ix, iz))
    ?? { ix, iz, delen: GEEN, rand: GEEN, hindernissen: GEEN, ruim: null, rondom: null, knopen: null };
  if (cel.delen === GEEN && cel.hindernissen === GEEN) cellen.set(sleutel(ix, iz), cel);
  return cel;
}

function maakDeel(vloer: Vloer, inTrein: boolean) {
  const [vlak, gaten] = [naarRand(vloer.vlak), (vloer.gaten ?? []).map(naarRand)];
  const vakken = vakkenVan(vlak, gaten);
  const isDeur = vloer.soort === 'deur';
  const soort = { isTrein: inTrein && !isDeur, inTrein, isDeur };
  const deel: Vloerdeel = { vloer, vlak, gaten, ...soort, vakken: [], overgangen: null, editie: 0 };
  return { deel, vakken };
}

/** Alles waar je op en tegenaan kunt lopen, vindbaar per vak. */
export function maakCellen<K extends { buren: unknown }>(): Cellen<K> {
  const cellen = new Map<number, Cel<K>>();
  const { gebruik, vergeet, bundel } = maakVergeter(cellen);
  const bij = (ix: number, iz: number) => cellen.get(sleutel(ix, iz));
  const celVoor = (ix: number, iz: number) => zoekOfMaak(cellen, ix, iz);
  const vloeren = new Set<Vloerdeel>();

  return {
    bij,
    bundel,
    vloeren,
    voegVloerToe(vloer, inTrein) {
      const { deel, vakken } = maakDeel(vloer, inTrein);
      vloeren.add(deel);
      // De vloer onthoudt de vakken van de kaart zelf; een eigen lijst met dezelfde nummers kost megabytes.
      deel.vakken = legIn(deel, vakken, celVoor);
      vergeet(deel.vakken);
      return () => {
        vloeren.delete(deel);
        deel.overgangen = null;
        deel.editie++;
        vergeet(deel.vakken);
        for (const { ix, iz } of deel.vakken) {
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
      gebruik();
      return (cel.ruim ??= isRuimRond(cel, bij));
    },
    rondom(cel) {
      gebruik();
      return (cel.rondom ??= kijkRondom(cel, bij));
    },
  };
}
