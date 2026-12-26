import type { Plaats } from '../wereld/typen';
import type { Cel, Cellen, Vloerdeel } from './cellen';
import { liftNaam, ligtOp } from './cellen';
import { isTrap, kanDicht, MAX_STAP_M, overZijkant, sluitAan, ZIJKANT_M, ZIJKANT_ROUTE_M } from './staan';
import type { Deuren, Ondergrond, Staan } from './staan';
import { sleutel, vakVan, VAK_M } from './vakken';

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
  direct: Zoekstand;
  rustig: Zoekstand;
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
const DEURSTAP_M = 0.2;
const VOOR_DEUR_M = 0.7;
/** Tussen twee kijkpunten blijft zo 0,31 m vrij: genoeg voor een loper van 0,3 m. */
const KIJKSTAP_M = 0.25;

const nieuw = (): Zoekstand => ({ beurt: 0, kosten: 0, via: null, klaar: false });
const leeg = () => ({ deur: null, krap: false, hulp: false, buren: null, direct: nieuw(), rustig: nieuw() });

/** Plekken binnen een vak, van het midden naar buiten. */
const plekken = (aantal: number) =>
  Array.from({ length: aantal * aantal }, (_, i) => [((i % aantal) + 0.5) / aantal, (Math.floor(i / aantal) + 0.5) / aantal] as const)
    .sort((a, b) => Math.hypot(a[0] - 0.5, a[1] - 0.5) - Math.hypot(b[0] - 0.5, b[1] - 0.5));
const GROF = plekken(3);
const FIJN = plekken(7);

type Punt2 = readonly [x: number, z: number];

interface Middenlijnen {
  /** Punten op de middenlijnen, per vak; die in de lengte staan voorop. */
  perVak: ReadonlyMap<number, readonly Punt2[]>;
  /** Waar het midden van een ander deurtje dit midden kruist. */
  kruising: (ander: Vloerdeel) => Punt2;
}

function zoekMiddenlijnen({ vlak, inTrein }: Vloerdeel): Middenlijnen {
  const hoeken = Array.from({ length: vlak.length / 2 }, (_, i): Punt2 => [vlak[i * 2]!, vlak[i * 2 + 1]!]);
  const zijden = hoeken.map(([x, z], i) => {
    const [a, b] = hoeken[(i + 1) % hoeken.length]!;
    return { dx: a - x, dz: b - z, lang: Math.hypot(a - x, b - z) };
  });
  const { dx, dz, lang } = zijden.reduce((langste, zijde) => (zijde.lang > langste.lang ? zijde : langste));
  const [rx, rz] = [dx / lang, dz / lang];
  const bereik = (maten: number[]) => [Math.min(...maten) - VOOR_DEUR_M, Math.max(...maten) + VOOR_DEUR_M] as const;
  const [l1, l2] = bereik(hoeken.map(([x, z]) => x * rx + z * rz));
  const [d1, d2] = bereik(hoeken.map(([x, z]) => z * rx - x * rz));
  const plek = (l: number, d: number): Punt2 => [l * rx - d * rz, l * rz + d * rx];
  const reeks = (van: number, tot: number) => {
    const aantal = Math.max(1, Math.ceil((tot - van) / DEURSTAP_M));
    return Array.from({ length: aantal }, (_, i) => van + ((i + 0.5) * (tot - van)) / aantal);
  };
  // In de trein is het zo krap dat een punt van de dwarslijn alleen maar de plaats inneemt van een punt waar je wel langs kunt.
  const opzij = inTrein ? [] : reeks(d1, d2).map((d) => plek((l1 + l2) / 2, d));
  const perVak = new Map<number, Punt2[]>();
  for (const punt of [...reeks(l1, l2).map((l) => plek(l, (d1 + d2) / 2)), ...opzij]) {
    const vak = sleutel(vakVan(punt[0]), vakVan(punt[1]));
    perVak.set(vak, [...(perVak.get(vak) ?? []), punt]);
  }
  const kruising = ({ vlak: [ax, az, , , bx, bz] }: Vloerdeel) => plek(((ax! + bx!) / 2) * rx + ((az! + bz!) / 2) * rz, (d1 + d2) / 2);
  return { perVak, kruising };
}

/** Een gang in de trein ligt in honderd vakken; de lijnen zelf hoeven we maar één keer te trekken. */
const bekendeLijnen = new WeakMap<Vloerdeel, Middenlijnen>();

/** Plekken op de middenlijnen van een deuropening en er recht voor. Zo vinden we ook een poortje waar geen rasterpunt in past. */
function middenlijnen(deel: Vloerdeel, { ix, iz }: Cel<Looppunt>, kruis: readonly Vloerdeel[] = []): Punt2[] {
  const { perVak, kruising } = bekendeLijnen.get(deel) ?? zoekMiddenlijnen(deel);
  if (!bekendeLijnen.has(deel)) bekendeLijnen.set(deel, { perVak, kruising });
  const ver = ([x, z]: Punt2) => Math.hypot(x / VAK_M - ix - 0.5, z / VAK_M - iz - 0.5);
  // Waar het midden van een deurtje dit midden kruist, kun je de hoek om.
  const kruisingen = kruis.map(kruising).filter(([x, z]) => vakVan(x) === ix && vakVan(z) === iz);
  return [...kruisingen, ...[...(perVak.get(sleutel(ix, iz)) ?? [])].sort((a, b) => ver(a) - ver(b))];
}

export interface Looppunten {
  bij: (ix: number, iz: number) => readonly Looppunt[];
  /** Precies deze plek, of null als daar geen vloer is. */
  opPlek: (plek: Plaats) => Looppunt | null;
  /** Precies deze plek in een deur of poortje dat nu dicht is, of null als je daar niet in staat. */
  inDichteDeur: (plek: Plaats) => Looppunt | null;
  /** Punten vlakbij. Of je er echt heen kunt is duur om te meten; dat vraag je met `kan` pas als je het wilt weten. */
  buren: (punt: Looppunt) => readonly Buur[];
  kan: (punt: Looppunt, buur: Buur) => boolean;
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
    return { ...leeg(), x, y: grond.y, z, deel, deur, krap };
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
      const eigen = deel.isTrein && deel.vlak.length === 8 ? middenlijnen(deel, cel, smal) : [];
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
    cel.knopen ??= maak(cel);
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

  const liftburen = (punt: Looppunt, hier: readonly Looppunt[]): Buur[] =>
    hier.filter(({ deel }) => deel !== punt.deel && deel.vloer.soort === 'lift' && liftNaam(deel.vloer.id) === liftNaam(punt.deel.vloer.id))
      .map((naar) => ({ naar, meters: Math.abs(naar.y - punt.y), extra: LIFT_EXTRA_M, deur: null, kan: true, opzij: false }));

  const puntOp = ({ x, z }: Plaats, grond: Ondergrond | null): Looppunt | null =>
    grond && { ...leeg(), x, y: grond.y, z, deel: grond.deel };
  const opPlek = (plek: Plaats) => puntOp(plek, staan.ondergrond(plek.x, plek.z, plek.y));
  const inDichteDeur = (plek: Plaats) => puntOp(plek, staan.dichteDeur(plek));

  return { bij, opPlek, inDichteDeur, vrij, buren: (punt) => (punt.buren ??= zoekBuren(punt)), kan };
}
