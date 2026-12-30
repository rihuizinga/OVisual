import type { Plaats, Vloer, Vloersoort } from '../wereld/typen';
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
export const ZIJKANT_M = 0.28;
/** Een route blijft daar liever ruim onder: anders is een duwtje opzij genoeg om voor een te hoge tree te staan. */
export const ZIJKANT_ROUTE_M = 0.2;
/** Twee stukken perron sluiten in de bron soms net niet aan; over zo'n naad loop je gewoon heen. */
const NAAD_M = 0.1;
const PEIL_M = 0.05;
const FIJN_M = 0.01;

const cirkel = (aantal: number) =>
  Array.from({ length: aantal }, (_, i) => [Math.cos((i * 2 * Math.PI) / aantal), Math.sin((i * 2 * Math.PI) / aantal)] as const);
const RONDOM = cirkel(8);
/** Voor routes kijken we fijner, zodat een loper later nergens achter een hoekje blijft haken. */
const RONDOM_FIJN = cirkel(12);

export interface Ondergrond {
  deel: Vloerdeel;
  y: number;
}
type Staplek = Ondergrond & { x: number; z: number };

/**
 * `open`: deuren zoals ze nu zijn. `route`: ook zo, maar een liftdeur (`wachtbaar`) gaat straks open.
 * `kaart`: ook een dicht poortje gaat straks open. `alles`: alsof elke deur open is. `geen`: alsof elke deur dicht is.
 * Een vloer: alsof alleen die deur open is. Bij die laatste twee telt een hele vloer die dicht kan gewoon mee.
 */
export type Deuren = 'open' | 'route' | 'kaart' | 'alles' | 'geen' | Vloerdeel;

/** Een trein in of uit kan alleen via een deur, ook als de wand vlak langs het perron staat. */
export const sluitAan = (a: Vloerdeel, b: Vloerdeel): boolean => a.isTrein === b.isTrein || a.isDeur || b.isDeur;

export const isTrap = ({ vloer: { soort } }: { vloer: { soort: Vloersoort } }): boolean => soort === 'trap' || soort === 'roltrap';

/** Een trap op of af gaat bij het begin of eind; aan de zijkant zit een leuning. */
export const overZijkant = (van: Ondergrond, naar: Ondergrond, hoogstens = ZIJKANT_M): boolean =>
  van.deel !== naar.deel && (isTrap(van.deel) || isTrap(naar.deel)) && Math.abs(naar.y - van.y) > hoogstens;

export interface Staan {
  /** De hoogste vloer binnen een stap van `y`, of null als daar niets is of het plafond te laag hangt. */
  ondergrond: (x: number, z: number, y: number, vanaf?: Vloerdeel | null, deuren?: Deuren) => Ondergrond | null;
  /** Of iemand met deze straal hier past: overal vloer onder de voeten en niets in de weg. */
  pas: (x: number, z: number, grond: Ondergrond, straal: number, deuren?: Deuren, fijn?: boolean) => boolean;
  /** Net als `pas`, maar zonder je smal te maken in een deur of trein: een rolstoel is overal even breed. */
  wijd: (x: number, z: number, grond: Ondergrond, straal: number, deuren: Deuren) => boolean;
  /** De dichte deur waar je in staat, bijvoorbeeld een poortje dat achter je dichtging terwijl je bleef staan. */
  dichteDeur: (plek: Plaats) => Ondergrond | null;
  /** De deur op deze plek, open of dicht. */
  deurBij: (plek: Plaats) => Vloer | null;
  /** Of er op deze plek iets in de weg staat, los van de vloer. */
  botst: (plek: Plaats, straal: number) => boolean;
  /**
   * Zit er iets tussen als je van de ene op de andere vloer stapt: een dichte deur, of een kier zo breed als een wand?
   * Vloeren aan weerskanten van een deur raken elkaar soms, dus dat er vloer ligt zegt niet genoeg.
   */
  gescheiden: (van: Staplek, naar: Staplek, deuren?: Deuren) => boolean;
  /** Of een open rand dichterbij is dan `ver`; een trapgat telt niet mee. */
  bijRand: (x: number, z: number, grond: Ondergrond, ver: number) => boolean;
}

/** Kom je hier nu door, of bij een lift en met een kaart ook bij een poortje: straks? */
export const isDoorgang = ({ vloer: { open, wachtbaar, poort } }: Vloerdeel, metKaart = false): boolean =>
  wachtbaar === true || (metKaart && poort !== undefined) || open === undefined || open();

/** Een deur of vloer die dicht kan, zoals de wc in de trein. Een schuifdeur die altijd opengaat telt niet. */
export const kanDicht = ({ vloer }: Vloerdeel): boolean => vloer.open !== undefined;

function telt(deel: Vloerdeel, deuren: Deuren): boolean {
  if (deuren === 'alles' || !kanDicht(deel)) return true;
  // Een hele vloer die dicht kan, zoals van een winkel na sluitingstijd, is geen deur: zijn looppunten weten zelf dat hij open moet zijn.
  if (deuren === 'geen') return !deel.isDeur;
  if (typeof deuren === 'object') return deel === deuren || !deel.isDeur;
  if (deuren === 'open') return deel.vloer.open?.() ?? true;
  return isDoorgang(deel, deuren === 'kaart');
}

function botst<K>(cellen: Cellen<K>, x: number, z: number, y: number, straal: number): boolean {
  const midden = cellen.bij(vakVan(x), vakVan(z));
  if (midden && straal < VAK_M && cellen.rondom(midden).kaal) return false;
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
  const midden = cellen.bij(vakVan(x), vakVan(z));
  if (midden && ver < VAK_M && cellen.rondom(midden).vol.includes(deel)) return true;
  for (let ix = vakVan(x - ver); ix <= vakVan(x + ver); ix++) {
    for (let iz = vakVan(z - ver); iz <= vakVan(z + ver); iz++) {
      const cel = cellen.bij(ix, iz);
      if (cel?.rand[cel.delen.indexOf(deel)] !== null) return false;
    }
  }
  return true;
}

const zoekDicht = <K>(cel: Cel<K> | undefined, x: number, z: number, y: number, deuren: Deuren): Vloerdeel | undefined =>
  cel?.delen.find((deel, i) =>
    deel.isDeur && !telt(deel, deuren) && ligtOp(cel, i, x, z) && Math.abs(deel.vloer.hoogte(x, z) - y) < MAX_STAP_M);

const zoekDeur = <K>(cel: Cel<K> | undefined, x: number, z: number, y: number): Vloerdeel | undefined =>
  cel?.delen.find((deel, i) => deel.isDeur && ligtOp(cel, i, x, z) && Math.abs(deel.vloer.hoogte(x, z) - y) < MAX_STAP_M);

function dichteDeur<K>(cel: Cel<K> | undefined, { x, y, z }: Plaats): Ondergrond | null {
  const deel = zoekDicht(cel, x, z, y, 'open');
  return deel ? { deel, y: deel.vloer.hoogte(x, z) } : null;
}

type Ligt = (x: number, z: number, grond: Ondergrond, deuren: Deuren) => boolean;

function maakScheiding<K>(cellen: Cellen<K>, ligtVloer: Ligt): Staan['gescheiden'] {
  const celBij = (x: number, z: number) => cellen.bij(vakVan(x), vakVan(z));
  /** Aan weerskanten van een deur ligt soms dezelfde vloer. */
  const bijDeur = (a: Staplek, b: Staplek) => {
    for (let ix = vakVan(Math.min(a.x, b.x)); ix <= vakVan(Math.max(a.x, b.x)); ix++) {
      for (let iz = vakVan(Math.min(a.z, b.z)); iz <= vakVan(Math.max(a.z, b.z)); iz++) {
        const cel = cellen.bij(ix, iz);
        if (cel && cellen.rondom(cel).deur) return true;
      }
    }
    return false;
  };
  return (van, naar, deuren = 'open') => {
    const zelfde = van.deel === naar.deel;
    if (zelfde && !bijDeur(van, naar)) return false;
    const [dx, dz] = [naar.x - van.x, naar.z - van.z];
    const ver = Math.hypot(dx, dz);
    const plek = (meter: number) => [van.x + (dx * meter) / ver, van.z + (dz * meter) / ver] as const;
    const ligt = (meter: number) => {
      const [x, z] = plek(meter);
      return ligtVloer(x, z, van, deuren) || ligtVloer(x, z, naar, deuren);
    };
    // Eerst grof kijken; alleen waar geen vloer ligt meten we precies hoe breed het gat is.
    for (let meter = 0; meter < ver + PEIL_M; meter += PEIL_M) {
      const hier = Math.min(meter, ver);
      const [x, z] = ver > 0 ? plek(hier) : [van.x, van.z];
      // Steekt de drempel van een dichte deur over de vloer waar je op loopt, dan mag je er gewoon langs.
      if (zoekDicht(celBij(x, z), x, z, naar.y, deuren) && !(zelfde && ligtVloer(x, z, van, 'geen'))) return true;
      if (zelfde || ver === 0 || ligt(hier)) continue;
      let [begin, eind] = [hier, hier];
      while (begin > 0 && eind - begin <= NAAD_M && !ligt(begin - FIJN_M)) begin -= FIJN_M;
      while (eind < ver && eind - begin <= NAAD_M && !ligt(eind + FIJN_M)) eind += FIJN_M;
      if (eind - begin + FIJN_M > NAAD_M) return true;
    }
    return false;
  };
}

/** Meet of er rond een plek overal vloer ligt en niets in de weg staat. */
function maakVrijRond<K>(cellen: Cellen<K>, ligtVloer: Ligt) {
  function vloerRondom(x: number, z: number, r: number, grond: Ondergrond, deuren: Deuren, fijn: boolean): boolean {
    for (const [dx, dz] of fijn ? RONDOM_FIJN : RONDOM) {
      if (ligtVloer(x + dx * r, z + dz * r, grond, deuren)) continue;
      if (!ligtVloer(x + dx * (r + NAAD_M), z + dz * (r + NAAD_M), grond, deuren)) return false;
    }
    return true;
  }

  // Eerst de meubels: dat is snel gemeten, en daar loopt het meestal op stuk.
  return (x: number, z: number, r: number, grond: Ondergrond, deuren: Deuren, fijn: boolean) =>
    !botst(cellen, x, z, grond.y, r) && (middenOp(cellen, x, z, r, grond.deel) || vloerRondom(x, z, r, grond, deuren, fijn));
}

export function maakStaan<K>(cellen: Cellen<K>): Staan {
  const celBij = (x: number, z: number): Cel<K> | undefined => cellen.bij(vakVan(x), vakVan(z));

  /** Midden op één grote vloer is er niets te meten. */
  function midOpen(x: number, z: number, ver: number): boolean {
    const cel = celBij(x, z);
    return cel !== undefined && ver < VAK_M && cellen.isRuim(cel);
  }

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

  const vrijRond = maakVrijRond(cellen, ligtVloer);
  return {
    ondergrond,
    wijd: (x, z, grond, straal, deuren) => vrijRond(x, z, straal, grond, deuren, true),
    deurBij: ({ x, y, z }) => zoekDeur(celBij(x, z), x, z, y)?.vloer ?? null,
    dichteDeur: (plek) => dichteDeur(celBij(plek.x, plek.z), plek),
    botst: ({ x, y, z }, straal) => botst(cellen, x, z, y, straal),
    gescheiden: maakScheiding(cellen, ligtVloer),
    pas(x, z, grond, straal, deuren = 'open', fijn = false) {
      if (midOpen(x, z, straal)) return true;
      const { inTrein, isDeur } = grond.deel;
      const r = Math.min(straal, inTrein ? STRAAL_TREIN_M : isDeur ? STRAAL_DEUR_M : Infinity);
      return vrijRond(x, z, r, grond, deuren, fijn);
    },
    bijRand(x, z, grond, ver) {
      if (midOpen(x, z, ver)) return false;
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
