import type { Plaats } from '../wereld/typen';
import type { Cel, Cellen, Vloerdeel } from './cellen';
import { liftNaam, ligtOp } from './cellen';
import { isTrap, MAX_STAP_M, overZijkant, sluitAan, type Staan } from './staan';
import { vakVan, VAK_M } from './vakken';

export interface Buur {
  naar: Looppunt;
  meters: number;
  /** Seconden die een lift ongeveer extra kost, uitgedrukt in meters lopen. */
  extra: number;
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

/** Plekken op de middenlijnen van een deuropening en er recht voor. Zo vinden we ook een poortje waar geen rasterpunt in past. */
function deurmidden({ vlak }: Vloerdeel, { ix, iz }: Cel<Looppunt>): [x: number, z: number][] {
  const hoeken = Array.from({ length: vlak.length / 2 }, (_, i): [number, number] => [vlak[i * 2]!, vlak[i * 2 + 1]!]);
  const zijden = hoeken.map(([x, z], i) => {
    const [a, b] = hoeken[(i + 1) % hoeken.length]!;
    return { dx: a - x, dz: b - z, lang: Math.hypot(a - x, b - z) };
  });
  const { dx, dz, lang } = zijden.reduce((langste, zijde) => (zijde.lang > langste.lang ? zijde : langste));
  const [rx, rz] = [dx / lang, dz / lang];
  const langs = hoeken.map(([x, z]) => x * rx + z * rz);
  const dwars = hoeken.map(([x, z]) => z * rx - x * rz);
  const bereik = (maten: number[]) => [Math.min(...maten) - VOOR_DEUR_M, Math.max(...maten) + VOOR_DEUR_M] as const;
  const [[l1, l2], [d1, d2]] = [bereik(langs), bereik(dwars)];
  const plek = (l: number, d: number): [number, number] => [l * rx - d * rz, l * rz + d * rx];
  const reeks = (van: number, tot: number) => {
    const aantal = Math.max(1, Math.ceil((tot - van) / DEURSTAP_M));
    return Array.from({ length: aantal }, (_, i) => van + ((i + 0.5) * (tot - van)) / aantal);
  };
  const alle = [...reeks(l1, l2).map((l) => plek(l, (d1 + d2) / 2)), ...reeks(d1, d2).map((d) => plek((l1 + l2) / 2, d))];
  const ver = ([x, z]: [number, number]) => Math.hypot(x / VAK_M - ix - 0.5, z / VAK_M - iz - 0.5);
  return alle.filter(([x, z]) => vakVan(x) === ix && vakVan(z) === iz).sort((a, b) => ver(a) - ver(b));
}

export interface Looppunten {
  bij: (ix: number, iz: number) => readonly Looppunt[];
  /** Precies deze plek, of null als daar geen vloer is. */
  opPlek: (plek: Plaats) => Looppunt | null;
  buren: (punt: Looppunt) => readonly Buur[];
  /**
   * Of je in een rechte lijn van het ene naar het andere punt kunt lopen. `krapMag`: ook langs de rand.
   * Met `mag` tellen deuren zoals ze nu zijn; zonder telt elke deur als open, want dat antwoord onthouden we.
   */
  vrij: (van: Looppunt, naar: Looppunt, krapMag: (x: number, z: number) => boolean, mag?: (deel: Vloerdeel) => boolean) => boolean;
}

/** In en rond een lift blijft het bij één punt: anders blijven mensen er verspreid in staan en kan niemand er meer langs. */
const magMeer = ({ hindernissen }: Cel<Looppunt>, { isDeur, vloer }: Vloerdeel, deuren: readonly Vloerdeel[]) =>
  hindernissen.length > 0 && !isDeur && vloer.soort !== 'lift' && !deuren.some((deur) => deur.vloer.wachtbaar);

/** Zoekt per vak en per vloer goede plekken om te staan. */
function maakPuntzoeker(cellen: Cellen<Looppunt>, { ondergrond, pas, bijRand }: Staan): Looppunten['bij'] {
  function probeer(deel: Vloerdeel, x: number, z: number, deuren: Vloerdeel[]): Looppunt | null {
    const grond = ondergrond(x, z, deel.vloer.hoogte(x, z), deel, 'alles');
    if (grond?.deel !== deel || !pas(x, z, grond, LOOPSTRAAL_M, 'alles', true)) return null;
    const deur = deel.isDeur ? deel : deuren.length > 0 && !pas(x, z, grond, LOOPSTRAAL_M, 'geen')
      ? (deuren.find((kandidaat) => sluitAan(kandidaat, deel)) ?? null) : null;
    const krap = deel.vloer.soort === 'perron' && bijRand(x, z, grond, RAND_M);
    return { ...leeg(), x, y: grond.y, z, deel, deur, krap };
  }

  function deurenRond(ix: number, iz: number): Vloerdeel[] {
    const uit = new Set<Vloerdeel>();
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) for (const deel of cellen.bij(ix + dx, iz + dz)?.delen ?? []) if (deel.isDeur) uit.add(deel);
    }
    return [...uit];
  }

  function maak(cel: Cel<Looppunt>): Looppunt[] {
    cellen.isRuim(cel);
    const deuren = deurenRond(cel.ix, cel.iz);
    return cel.delen.flatMap((deel, welke) => {
      let krap: Looppunt | null = null;
      const goed: Looppunt[] = [];
      const meer = magMeer(cel, deel, deuren);
      const raster = (deel.isTrein || deel.isDeur || meer ? FIJN : GROF)
        .map(([fx, fz]) => [(cel.ix + fx) * VAK_M, (cel.iz + fz) * VAK_M] as const);
      const bijDeur = deel.isTrein ? [] : deuren.flatMap((deur) => deurmidden(deur, cel));
      for (const [x, z] of [...bijDeur, ...raster]) {
        if (goed.some((punt) => Math.hypot(punt.x - x, punt.z - z) < UITEEN_M)) continue;
        const punt = ligtOp(cel, welke, x, z) ? probeer(deel, x, z, deuren) : null;
        if (punt?.krap === false) goed.push(Object.assign(punt, { hulp: goed.length > 0 }));
        if (goed.length > 0 && !meer) break;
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

function maakVrij(cellen: Cellen<Looppunt>, { ondergrond, pas, bijRand }: Staan): Looppunten['vrij'] {
  return (van, naar, krapMag, mag) => {
    const deuren = mag ? 'route' : 'alles';
    const [dx, dz] = [naar.x - van.x, naar.z - van.z];
    const delen = Math.max(1, Math.ceil(Math.hypot(dx, dz) / KIJKSTAP_M));
    let [y, deel] = [van.y, van.deel];
    const langsTrap = !isTrap(van.deel) && !isTrap(naar.deel) && Math.abs(van.y - naar.y) < MAX_STAP_M;
    for (let i = 1; i <= delen; i++) {
      const t = i / delen;
      const [x, z] = [van.x + dx * t, van.z + dz * t];
      const cel = cellen.bij(vakVan(x), vakVan(z));
      if (!cel) return false;
      const grond = ondergrond(x, z, y, deel, deuren);
      if (!grond || !pas(x, z, grond, LOOPSTRAAL_M - 0.02, deuren, true)) return false;
      if (mag && !mag(grond.deel)) return false;
      // Over de onderste treden een hoek afsnijden doet niemand.
      if (overZijkant({ deel, y }, grond) || (langsTrap && isTrap(grond.deel))) return false;
      if (grond.deel.vloer.soort === 'perron' && !krapMag(x, z) && bijRand(x, z, grond, RAND_M)) return false;
      // De loper volgt de vloer; wijkt die te ver van de rechte lijn af, dan hoort hier een tussenpunt.
      if (Math.abs(grond.y - (van.y + (naar.y - van.y) * t)) > 0.3) return false;
      [y, deel] = [grond.y, grond.deel];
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

  function zoekBuren(punt: Looppunt): Buur[] {
    const [ix, iz] = [vakVan(punt.x), vakVan(punt.z)];
    const uit: Buur[] = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (const naar of bij(ix + dx, iz + dz)) {
          if (naar === punt || !sluitAan(punt.deel, naar.deel)) continue;
          const vlak = Math.hypot(naar.x - punt.x, naar.z - punt.z);
          if (Math.abs(naar.y - punt.y) > MAX_STAP_M + vlak * 1.5) continue;
          // Heen kan het net zo goed als terug; dat hoeven we maar één keer te meten.
          const kan = naar.buren ? naar.buren.some((buur) => buur.naar === punt) : open(punt, naar) || vrij(punt, naar, () => true);
          if (kan) uit.push({ naar, meters: Math.hypot(vlak, naar.y - punt.y), extra: naar.hulp ? HULP_EXTRA_M : 0 });
        }
      }
    }
    return punt.deel.vloer.soort === 'lift' ? [...uit, ...liftburen(punt, bij(ix, iz))] : uit;
  }

  const liftburen = (punt: Looppunt, hier: readonly Looppunt[]): Buur[] =>
    hier.filter(({ deel }) => deel !== punt.deel && deel.vloer.soort === 'lift' && liftNaam(deel.vloer.id) === liftNaam(punt.deel.vloer.id))
      .map((naar) => ({ naar, meters: Math.abs(naar.y - punt.y), extra: LIFT_EXTRA_M }));

  const opPlek = ({ x, y, z }: Plaats): Looppunt | null => {
    const grond = staan.ondergrond(x, z, y);
    return grond && { ...leeg(), x, y: grond.y, z, deel: grond.deel };
  };

  return { bij, opPlek, vrij, buren: (punt) => (punt.buren ??= zoekBuren(punt)) };
}
