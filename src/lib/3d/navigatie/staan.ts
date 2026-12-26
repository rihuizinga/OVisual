import type { Vloersoort } from '../wereld/typen';
import type { Cel, Cellen, Vloerdeel } from './cellen';
import { ligtOp } from './cellen';
import { inRand, totRand2 } from './rand';
import { vakVan, VAK_M } from './vakken';

/** Hoogste drempel of trede die je in één keer op stapt. */
export const MAX_STAP_M = 0.45;
/** Zoveel ruimte heb je boven je hoofd nodig. */
const HOOFDRUIMTE_M = 1.9;
/** Een gangpad in de trein is smal: daar maak je je schouders klein. */
const STRAAL_TREIN_M = 0.2;
/** Door een poortje van 80 centimeter loop je iets smaller dan door een hal. */
const STRAAL_DEUR_M = 0.26;
const SPELING_M = 0.1;
/** Meer hoogteverschil dan dit is er bij de eerste of laatste tree niet. */
const ZIJKANT_M = 0.28;
/** Twee stukken perron sluiten in de bron soms net niet aan; over zo'n naad loop je gewoon heen. */
const NAAD_M = 0.1;

const cirkel = (aantal: number) =>
  Array.from({ length: aantal }, (_, i) => [Math.cos((i * 2 * Math.PI) / aantal), Math.sin((i * 2 * Math.PI) / aantal)] as const);
const RONDOM = cirkel(8);
/** Voor routes kijken we fijner, zodat een loper later nergens achter een hoekje blijft haken. */
const RONDOM_FIJN = cirkel(12);

export interface Ondergrond {
  deel: Vloerdeel;
  y: number;
}

/**
 * `open`: deuren zoals ze nu zijn. `route`: ook zo, maar een liftdeur (`wachtbaar`) gaat straks open.
 * `alles`: alsof elke deur open is. `geen`: alsof er geen deuren zijn.
 */
export type Deuren = 'open' | 'route' | 'alles' | 'geen';

/** Een trein in of uit kan alleen via een deur, ook als de wand vlak langs het perron staat. */
export const sluitAan = (a: Vloerdeel, b: Vloerdeel): boolean => a.isTrein === b.isTrein || a.isDeur || b.isDeur;

export const isTrap = ({ vloer: { soort } }: { vloer: { soort: Vloersoort } }): boolean => soort === 'trap' || soort === 'roltrap';

/** Een trap op of af gaat bij het begin of eind; aan de zijkant zit een leuning. */
export const overZijkant = (van: Ondergrond, naar: Ondergrond): boolean =>
  van.deel !== naar.deel && (isTrap(van.deel) || isTrap(naar.deel)) && Math.abs(naar.y - van.y) > ZIJKANT_M;

export interface Staan {
  /** De hoogste vloer binnen een stap van `y`, of null als daar niets is of het plafond te laag hangt. */
  ondergrond: (x: number, z: number, y: number, vanaf?: Vloerdeel | null, deuren?: Deuren) => Ondergrond | null;
  /** Of iemand met deze straal hier past: overal vloer onder de voeten en niets in de weg. */
  pas: (x: number, z: number, grond: Ondergrond, straal: number, deuren?: Deuren, fijn?: boolean) => boolean;
  /** Ligt hier een liftdeur die nu dicht is? De vloeren aan weerskanten raken elkaar bijna, dus alleen de deur houdt je tegen. */
  dichteLift: (x: number, z: number, y: number) => boolean;
  /** Of een open rand dichterbij is dan `ver`; een trapgat telt niet mee. */
  bijRand: (x: number, z: number, grond: Ondergrond, ver: number) => boolean;
}

/** Kom je hier nu door, of bij een lift: straks? */
export const isDoorgang = ({ vloer: { open, wachtbaar } }: Vloerdeel): boolean => wachtbaar === true || open === undefined || open();

function telt(deel: Vloerdeel, deuren: Deuren): boolean {
  if (deuren === 'alles') return true;
  if (deuren === 'geen') return !deel.isDeur;
  return deuren === 'route' ? isDoorgang(deel) : deel.vloer.open === undefined || deel.vloer.open();
}

function botst<K>(cellen: Cellen<K>, x: number, z: number, y: number, straal: number): boolean {
  for (let ix = vakVan(x - straal); ix <= vakVan(x + straal); ix++) {
    for (let iz = vakVan(z - straal); iz <= vakVan(z + straal); iz++) {
      for (const { hindernis, vlak } of cellen.bij(ix, iz)?.hindernissen ?? []) {
        if (hindernis.van >= y + HOOFDRUIMTE_M || hindernis.tot <= y + SPELING_M) continue;
        if (inRand(vlak, x, z) || totRand2(vlak, x, z) < straal * straal) return true;
      }
    }
  }
  return false;
}

/** Snelle uitkomst: alle vakken binnen `ver` liggen helemaal op dezelfde vloer als waar je staat. */
function middenOp<K>(cellen: Cellen<K>, x: number, z: number, ver: number, deel: Vloerdeel): boolean {
  for (let ix = vakVan(x - ver); ix <= vakVan(x + ver); ix++) {
    for (let iz = vakVan(z - ver); iz <= vakVan(z + ver); iz++) {
      const cel = cellen.bij(ix, iz);
      if (cel?.rand[cel.delen.indexOf(deel)] !== null) return false;
    }
  }
  return true;
}

const ligtDichteLift = <K>(cel: Cel<K> | undefined, x: number, z: number, y: number): boolean =>
  cel?.delen.some((deel, i) =>
    deel.vloer.wachtbaar && !telt(deel, 'open') && ligtOp(cel, i, x, z) && Math.abs(deel.vloer.hoogte(x, z) - y) < MAX_STAP_M) ?? false;

export function maakStaan<K>(cellen: Cellen<K>): Staan {
  const celBij = (x: number, z: number): Cel<K> | undefined => cellen.bij(vakVan(x), vakVan(z));

  function ondergrond(x: number, z: number, y: number, vanaf: Vloerdeel | null = null, deuren: Deuren = 'open'): Ondergrond | null {
    const cel = celBij(x, z);
    if (!cel) return null;
    let gekozen: Vloerdeel | null = null;
    let [hoogte, erboven] = [-Infinity, Infinity];
    for (let i = 0; i < cel.delen.length; i++) {
      const deel = cel.delen[i]!;
      if (vanaf && !sluitAan(vanaf, deel)) continue;
      if (!telt(deel, deuren) || !ligtOp(cel, i, x, z)) continue;
      const h = deel.vloer.hoogte(x, z);
      if (h > y + MAX_STAP_M) erboven = Math.min(erboven, h);
      else if (h >= y - MAX_STAP_M && h > hoogte) [gekozen, hoogte] = [deel, h];
    }
    return gekozen && erboven > hoogte + HOOFDRUIMTE_M ? { deel: gekozen, y: hoogte } : null;
  }

  function vloerRondom(x: number, z: number, r: number, grond: Ondergrond, deuren: Deuren, fijn: boolean): boolean {
    for (const [dx, dz] of fijn ? RONDOM_FIJN : RONDOM) {
      if (ligtVloer(x + dx * r, z + dz * r, grond, deuren)) continue;
      if (!ligtVloer(x + dx * (r + NAAD_M), z + dz * (r + NAAD_M), grond, deuren)) return false;
    }
    return true;
  }

  /** Alleen of er vloer ligt, voor de plekken rondom je voeten. */
  function ligtVloer(x: number, z: number, { deel: vanaf, y }: Ondergrond, deuren: Deuren): boolean {
    const cel = celBij(x, z);
    if (!cel) return false;
    for (let i = 0; i < cel.delen.length; i++) {
      const deel = cel.delen[i]!;
      if (!sluitAan(vanaf, deel) || !telt(deel, deuren) || !ligtOp(cel, i, x, z)) continue;
      if (Math.abs(deel.vloer.hoogte(x, z) - y) <= MAX_STAP_M + SPELING_M) return true;
    }
    return false;
  }

  return {
    ondergrond,
    dichteLift: (x, z, y) => ligtDichteLift(celBij(x, z), x, z, y),
    pas(x, z, grond, straal, deuren = 'open', fijn = false) {
      const cel = celBij(x, z);
      if (cel && straal < VAK_M && cellen.isRuim(cel)) return true;
      const { isTrein, isDeur } = grond.deel;
      const r = Math.min(straal, isTrein ? STRAAL_TREIN_M : isDeur ? STRAAL_DEUR_M : Infinity);
      return (middenOp(cellen, x, z, r, grond.deel) || vloerRondom(x, z, r, grond, deuren, fijn)) && !botst(cellen, x, z, grond.y, r);
    },
    bijRand(x, z, grond, ver) {
      const cel = celBij(x, z);
      if (cel && ver < VAK_M && cellen.isRuim(cel)) return false;
      // Iets verder kijken, want tussen acht richtingen in ligt de rand dichterbij.
      const r = ver / Math.cos(Math.PI / 8);
      if (middenOp(cellen, x, z, r, grond.deel)) return false;
      return RONDOM.some(([dx, dz]) => {
        const [a, b] = [x + dx * r, z + dz * r];
        return !ligtVloer(a, b, grond, 'geen') && !grond.deel.gaten.some((gat) => inRand(gat, a, b));
      });
    },
  };
}
