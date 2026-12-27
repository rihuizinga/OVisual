import type { Plaats } from '../wereld/typen';
import type { Cel, Cellen, Vloerdeel } from './cellen';
import { liftNaam, ligtOp } from './cellen';
import { isTrap, kanDicht, MAX_STAP_M, overZijkant, sluitAan, ZIJKANT_M, ZIJKANT_ROUTE_M } from './staan';
import type { Deuren, Ondergrond, Staan } from './staan';
import { vakVan, VAK_M } from './vakken';
import { middenlijnen } from './vloeren/middenlijnen';

export interface Buur {
  naar: Looppunt;
  meters: number;
  /** Seconden die een lift ongeveer extra kost, uitgedrukt in meters lopen. */
  extra: number;
  /** Deur die open moet zijn om van het ene naar het andere punt te komen; pas bekend na `kan`. */
  deur: Vloerdeel | null;
  /** Kun je er rechtstreeks heen? Null: nog niet gemeten. */
  kan: boolean | null;
  /** Gaat het van opzij over een tree die net niet te hoog is? Dat doe je alleen als het niet anders kan. */
  opzij: boolean;
}

/** Plek waar iemand kan staan: één per vloer per vak, of een paar als er een hindernis in het vak staat. */
export interface Looppunt {
  x: number;
  y: number;
  z: number;
  deel: Vloerdeel;
  /** Deur die open moet zijn om hier te kunnen staan. */
  deur: Vloerdeel | null;
  /** Dicht op de perronrand: hier loop je alleen als je er moet zijn. */
  krap: boolean;
  /** Extra punt naast een hindernis: alleen voor wie er anders niet door kan. */
  hulp: boolean;
  buren: Buur[] | null;
  /** Werkgegevens van de laatste zoektocht, apart voor direct en voor rustig zoeken: die lopen door elkaar. */
  direct: Zoekstand | null;
  rustig: Zoekstand | null;
}

export interface Zoekstand {
  beurt: number;
  kosten: number;
  via: Looppunt | null;
  klaar: boolean;
}

export const LOOPSTRAAL_M = 0.36;
export const RAND_M = 0.8;
const LIFT_EXTRA_M = 45;
/** Zo ver liggen punten naast een hindernis uit elkaar. Met maar één punt sluit een smal gangpad soms niet aan op het volgende vak. */
const UITEEN_M = 0.45;
const UITEEN_TREIN_M = 0.25;
const DEURTJE_M = 0.8;
/** Zoveel meter om is beter dan langs zo'n extra punt: midden in het gangpad kun je elkaar passeren. */
const HULP_EXTRA_M = 1;
/** Tussen twee kijkpunten blijft zo 0,31 m vrij: genoeg voor een loper van 0,3 m. */
const KIJKSTAP_M = 0.25;

/** Alles in één keer opgeschreven: met `...` kost elk punt een kwart meer geheugen, en het zijn er tienduizenden. */
const maakPunt = ({ x, z }: Pick<Plaats, 'x' | 'z'>, { y, deel }: Ondergrond, deur: Vloerdeel | null, krap: boolean): Looppunt =>
  ({ x, y, z, deel, deur, krap, hulp: false, buren: null, direct: null, rustig: null });

/** Plekken binnen een vak, van het midden naar buiten. */
const plekken = (aantal: number) =>
  Array.from({ length: aantal * aantal }, (_, i) => [((i % aantal) + 0.5) / aantal, (Math.floor(i / aantal) + 0.5) / aantal] as const)
    .sort((a, b) => Math.hypot(a[0] - 0.5, a[1] - 0.5) - Math.hypot(b[0] - 0.5, b[1] - 0.5));
const GROF = plekken(3);
const FIJN = plekken(7);

export interface Looppunten {
  bij: (ix: number, iz: number) => readonly Looppunt[];
  /** Precies deze plek, of null als daar geen vloer is. */
  opPlek: (plek: Plaats) => Looppunt | null;
  /** Precies deze plek in een deur of poortje dat nu dicht is, of null als je daar niet in staat. */
  inDichteDeur: (plek: Plaats) => Looppunt | null;
  /** Punten vlakbij. Of je er echt heen kunt is duur om te meten; dat vraag je met `kan` pas als je het wilt weten. */
  buren: (punt: Looppunt) => readonly Buur[];
  kan: (punt: Looppunt, buur: Buur) => boolean;
  /** Vergeet bij deze vloer lijsten waar niets in gemeten is, en in de rest de buren waar je niet heen kunt. Er gaat geen werk verloren. */
  ruimBuren: (deel: Vloerdeel) => void;
  /**
   * Of je in een rechte lijn van het ene naar het andere punt kunt lopen. `krapMag`: ook langs de rand.
   * Met `mag` tellen deuren zoals ze nu zijn; zonder telt elke deur als open, want dat antwoord onthouden we.
   */
  vrij: (
    van: Looppunt, naar: Looppunt, krapMag: (x: number, z: number) => boolean,
    mag?: (deel: Vloerdeel) => boolean, deuren?: Deuren, straal?: number, zijkant?: number,
  ) => boolean;
}

/** In en rond een lift blijft het bij één punt: anders blijven mensen er verspreid in staan en kan niemand er meer langs. */
const magMeer = ({ hindernissen }: Cel<Looppunt>, { isDeur, vloer }: Vloerdeel, deuren: readonly Vloerdeel[]) =>
  hindernissen.length > 0 && !isDeur && vloer.soort !== 'lift' && !deuren.some((deur) => deur.vloer.wachtbaar);

/** Door het deurtje van een treintoilet blijft maar een paar centimeter speling over: daar helpt alleen precies op het midden lopen. */
const isDeurtje = ({ inTrein, isDeur, vlak }: Vloerdeel) =>
  inTrein && isDeur && [0, 2].some((i) => Math.hypot(vlak[i + 2]! - vlak[i]!, vlak[i + 3]! - vlak[i + 1]!) < DEURTJE_M);

function deurenRond(cellen: Cellen<Looppunt>, ix: number, iz: number, ver: number): Vloerdeel[] {
  const uit = new Set<Vloerdeel>();
  for (let dx = -ver; dx <= ver; dx++) {
    for (let dz = -ver; dz <= ver; dz++) for (const deel of cellen.bij(ix + dx, iz + dz)?.delen ?? []) if (kanDicht(deel)) uit.add(deel);
  }
  return [...uit];
}

/** In de trein loop je door het midden van een strook; anders schuift een punt een nis in waar je niet recht uit komt. */
const heeftMidden = ({ inTrein, isTrein, vlak }: Vloerdeel) => (vlak.length === 8 ? isTrein : inTrein && vlak.length % 4 === 0);

/** Zoekt per vak en per vloer goede plekken om te staan. */
function maakPuntzoeker(cellen: Cellen<Looppunt>, { ondergrond, pas, bijRand }: Staan): Looppunten['bij'] {
  function probeer(deel: Vloerdeel, x: number, z: number, deuren: Vloerdeel[]): Looppunt | null {
    const grond = ondergrond(x, z, deel.vloer.hoogte(x, z), deel, 'alles');
    if (grond?.deel !== deel || !pas(x, z, grond, LOOPSTRAAL_M, 'alles', true)) return null;
    const past = (open: Deuren) => pas(x, z, grond, LOOPSTRAAL_M, open, true);
    const deur = kanDicht(deel) ? deel : deuren.length === 0 || past('geen') ? null : deuren.find(past);
    // Alleen met twee deuren tegelijk open: zo'n plek slaan we over.
    if (deur === undefined) return null;
    const krap = deel.vloer.soort === 'perron' && bijRand(x, z, grond, RAND_M);
    return maakPunt({ x, z }, grond, deur, krap);
  }

  function maak(cel: Cel<Looppunt>): Looppunt[] {
    cellen.isRuim(cel);
    const deuren = deurenRond(cellen, cel.ix, cel.iz, 1);
    return cel.delen.flatMap((deel, welke) => {
      let krap: Looppunt | null = null;
      const goed: Looppunt[] = [];
      const uiteen = deel.inTrein ? UITEEN_TREIN_M : UITEEN_M;
      const meer = magMeer(cel, deel, deuren);
      const raster = (deel.isTrein || deel.isDeur || meer ? FIJN : GROF)
        .map(([fx, fz]) => [(cel.ix + fx) * VAK_M, (cel.iz + fz) * VAK_M] as const);
      // Ook een hokje in de trein is zo smal dat alleen het midden past.
      const smal = deel.inTrein ? deuren.filter(isDeurtje) : deuren.filter(({ isDeur }) => isDeur);
      const bijDeurtje = deel.inTrein && smal.length > 0 && !meer;
      const eigen = heeftMidden(deel) ? middenlijnen(deel, cel, smal) : [];
      const midden = [...eigen.slice(0, 1), ...smal.flatMap((vlak) => middenlijnen(vlak, cel)), ...eigen.slice(1)];
      for (const [nummer, [x, z]] of [...midden, ...raster].entries()) {
        if (goed.some((punt) => Math.hypot(punt.x - x, punt.z - z) < uiteen)) continue;
        const punt = ligtOp(cel, welke, x, z) ? probeer(deel, x, z, deuren) : null;
        if (punt?.krap === false) goed.push(Object.assign(punt, { hulp: goed.length > 0 }));
        if (goed.length > 0 && !meer && !(bijDeurtje && nummer < midden.length - 1)) break;
        krap ??= punt;
      }
      return goed.length > 0 || !krap ? goed : [krap];
    });
  }

  return (ix, iz) => {
    const cel = cellen.bij(ix, iz);
    if (!cel) return [];
    // Een lijst die met `push` groeide houdt plek vrij voor zeventien punten; `slice` geeft die terug.
    cel.knopen ??= maak(cel).slice();
    return cel.knopen;
  };
}

function maakVrij(cellen: Cellen<Looppunt>, { ondergrond, pas, bijRand, gescheiden }: Staan): Looppunten['vrij'] {
  return (van, naar, krapMag, mag, deuren = mag ? 'route' : 'alles', straal = LOOPSTRAAL_M - 0.02, zijkant = ZIJKANT_ROUTE_M) => {
    const [dx, dz] = [naar.x - van.x, naar.z - van.z];
    const delen = Math.max(1, Math.ceil(Math.hypot(dx, dz) / KIJKSTAP_M));
    let [y, deel, vx, vz] = [van.y, van.deel, van.x, van.z];
    const langsTrap = !isTrap(van.deel) && !isTrap(naar.deel) && Math.abs(van.y - naar.y) < MAX_STAP_M;
    for (let i = 1; i <= delen; i++) {
      const t = i / delen;
      const [x, z] = [van.x + dx * t, van.z + dz * t];
      const cel = cellen.bij(vakVan(x), vakVan(z));
      if (!cel) return false;
      const grond = ondergrond(x, z, y, deel, deuren);
      if (!grond) return false;
      // Van het laatste punt weten we al dat je er past, tenzij er een deur bij komt kijken.
      const bekend = i === delen && naar.deur === null && !mag;
      if (!bekend && !pas(x, z, grond, straal, deuren, true)) return false;
      if (mag && (i === 1 || grond.deel !== deel) && !mag(grond.deel)) return false;
      if (gescheiden({ deel, y, x: vx, z: vz }, { ...grond, x, z }, deuren)) return false;
      // Over de onderste treden een hoek afsnijden doet niemand.
      if (overZijkant({ deel, y }, grond, zijkant) || (langsTrap && isTrap(grond.deel))) return false;
      if (grond.deel.vloer.soort === 'perron' && bijRand(x, z, grond, RAND_M) && !krapMag(x, z)) return false;
      // De loper volgt de vloer; wijkt die te ver van de rechte lijn af, dan hoort hier een tussenpunt.
      if (Math.abs(grond.y - (van.y + (naar.y - van.y) * t)) > 0.3) return false;
      [y, deel, vx, vz] = [grond.y, grond.deel, x, z];
    }
    return Math.abs(y - naar.y) < MAX_STAP_M && deel === naar.deel;
  };
}

export function maakLooppunten(cellen: Cellen<Looppunt>, staan: Staan): Looppunten {
  const [bij, vrij] = [maakPuntzoeker(cellen, staan), maakVrij(cellen, staan)];

  /** Midden op één grote vloer is er niets te controleren. */
  function open(a: Looppunt, b: Looppunt): boolean {
    if (a.deel !== b.deel) return false;
    const [van, naar] = [cellen.bij(vakVan(a.x), vakVan(a.z)), cellen.bij(vakVan(b.x), vakVan(b.z))];
    return van !== undefined && naar !== undefined && cellen.isRuim(van) && cellen.isRuim(naar);
  }

  /** Meet of je erheen kunt, en langs welke deur. We onthouden dit, dus het hangt niet af van wat nu open is. */
  function meet(punt: Looppunt, buur: Buur): void {
    const { naar } = buur;
    // Heen kan het net zo goed als terug; dat hoeven we maar één keer te meten.
    const terug = naar.buren?.find((een) => een.naar === punt);
    if (terug && terug.kan !== null) return void Object.assign(buur, { kan: terug.kan, deur: terug.deur, opzij: terug.opzij });
    const past = (deur: Deuren, zijkant?: number) => vrij(punt, naar, () => true, undefined, deur, undefined, zijkant);
    buur.kan = open(punt, naar) || past('geen');
    if (buur.kan) return;
    buur.opzij = punt.deel !== naar.deel && (isTrap(punt.deel) || isTrap(naar.deel)) && past('geen', ZIJKANT_M);
    if (buur.opzij) return void (buur.kan = true);
    const deuren = deurenRond(cellen, vakVan(punt.x), vakVan(punt.z), 2);
    buur.deur = deuren.length > 0 && past('alles') ? (deuren.find(past) ?? null) : null;
    buur.kan = buur.deur !== null;
  }

  function kan(punt: Looppunt, buur: Buur): boolean {
    if (buur.kan === null) meet(punt, buur);
    return buur.kan!;
  }

  function zoekBuren(punt: Looppunt): Buur[] {
    const [ix, iz] = [vakVan(punt.x), vakVan(punt.z)];
    const uit: Buur[] = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (const naar of bij(ix + dx, iz + dz)) {
          if (naar === punt || !sluitAan(punt.deel, naar.deel)) continue;
          const vlak = Math.hypot(naar.x - punt.x, naar.z - punt.z);
          if (Math.abs(naar.y - punt.y) > MAX_STAP_M + vlak * 1.5) continue;
          const extra = naar.hulp ? HULP_EXTRA_M : 0;
          uit.push({ naar, meters: Math.hypot(vlak, naar.y - punt.y), extra, deur: null, kan: null, opzij: false });
        }
      }
    }
    return punt.deel.vloer.soort === 'lift' ? [...uit, ...liftburen(punt, bij(ix, iz))] : uit;
  }

  function ruimBuren(deel: Vloerdeel): void {
    for (const { ix, iz } of deel.vakken) {
      for (const punt of cellen.bij(ix, iz)?.knopen ?? []) {
        if (punt.deel !== deel || !punt.buren) continue;
        if (punt.buren.every((buur) => buur.kan === null)) punt.buren = null;
        else if (punt.buren.some((buur) => buur.kan === false)) punt.buren = punt.buren.filter((buur) => buur.kan !== false).slice();
      }
    }
  }

  const liftburen = (punt: Looppunt, hier: readonly Looppunt[]): Buur[] =>
    hier.filter(({ deel }) => deel !== punt.deel && deel.vloer.soort === 'lift' && liftNaam(deel.vloer.id) === liftNaam(punt.deel.vloer.id))
      .map((naar) => ({ naar, meters: Math.abs(naar.y - punt.y), extra: LIFT_EXTRA_M, deur: null, kan: true, opzij: false }));

  const puntOp = (plek: Plaats, grond: Ondergrond | null): Looppunt | null => grond && maakPunt(plek, grond, null, false);
  const opPlek = (plek: Plaats) => puntOp(plek, staan.ondergrond(plek.x, plek.z, plek.y));
  const inDichteDeur = (plek: Plaats) => puntOp(plek, staan.dichteDeur(plek));

  return { bij, opPlek, inDichteDeur, vrij, buren: (punt) => (punt.buren ??= zoekBuren(punt).slice()), kan, ruimBuren };
}
