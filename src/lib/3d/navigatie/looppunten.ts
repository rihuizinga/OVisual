import type { Plaats } from '../wereld/typen';
import type { Cel, Cellen, Vloerdeel } from './cellen';
import { liftNaam, ligtOp } from './cellen';
import { MAX_STAP_M, sluitAan, type Staan } from './staan';
import { vakVan, VAK_M } from './vakken';

export interface Buur {
  naar: Looppunt;
  meters: number;
  /** Seconden die een lift ongeveer extra kost, uitgedrukt in meters lopen. */
  extra: number;
}

/** Plek waar iemand kan staan; hoogstens één per vloer per vak. */
export interface Looppunt {
  x: number;
  y: number;
  z: number;
  deel: Vloerdeel;
  /** Deur die open moet zijn om hier te kunnen staan. */
  deur: Vloerdeel | null;
  /** Dicht op de perronrand: hier loop je alleen als je er moet zijn. */
  krap: boolean;
  buren: Buur[] | null;
  /** Werkgegevens van de laatste zoektocht. */
  beurt: number;
  kosten: number;
  via: Looppunt | null;
  klaar: boolean;
}

export const LOOPSTRAAL_M = 0.36;
export const RAND_M = 0.8;
const LIFT_EXTRA_M = 45;
/** Tussen twee kijkpunten blijft zo 0,31 m vrij: genoeg voor een loper van 0,3 m. */
const KIJKSTAP_M = 0.25;
const ZIJKANT_M = 0.36;

const leeg = { deur: null, krap: false, buren: null, beurt: 0, kosten: 0, via: null, klaar: false };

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
  buren: (punt: Looppunt) => readonly Buur[];
  /**
   * Of je in een rechte lijn van het ene naar het andere punt kunt lopen. `krapMag`: ook langs de rand.
   * Met `mag` tellen deuren zoals ze nu zijn; zonder telt elke deur als open, want dat antwoord onthouden we.
   */
  vrij: (van: Looppunt, naar: Looppunt, krapMag: (x: number, z: number) => boolean, mag?: (deel: Vloerdeel) => boolean) => boolean;
}

export const isTrap = ({ vloer: { soort } }: Vloerdeel): boolean => soort === 'trap' || soort === 'roltrap';

/** Zoekt per vak en per vloer één goede plek om te staan. */
function maakPuntzoeker(cellen: Cellen<Looppunt>, { ondergrond, pas, bijRand }: Staan): Looppunten['bij'] {
  function probeer(deel: Vloerdeel, x: number, z: number, deuren: Vloerdeel[]): Looppunt | null {
    if (!ligtOp(deel, x, z)) return null;
    const grond = ondergrond(x, z, deel.vloer.hoogte(x, z), deel, 'alles');
    if (grond?.deel !== deel || !pas(x, z, grond, LOOPSTRAAL_M, 'alles', true)) return null;
    const deur = deel.isDeur ? deel : deuren.length > 0 && !pas(x, z, grond, LOOPSTRAAL_M, 'geen')
      ? (deuren.find((kandidaat) => sluitAan(kandidaat, deel)) ?? null) : null;
    const krap = deel.vloer.soort === 'perron' && bijRand(x, z, grond, RAND_M);
    return { ...leeg, x, y: grond.y, z, deel, deur, krap };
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
    return cel.delen.flatMap((deel) => {
      let krap: Looppunt | null = null;
      for (const [fx, fz] of deel.isTrein || deel.isDeur ? FIJN : GROF) {
        const punt = probeer(deel, (cel.ix + fx) * VAK_M, (cel.iz + fz) * VAK_M, deuren);
        if (punt && !punt.krap) return [punt];
        krap ??= punt;
      }
      return krap ? [krap] : [];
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
    const deuren = mag ? 'open' : 'alles';
    const [dx, dz] = [naar.x - van.x, naar.z - van.z];
    const delen = Math.max(1, Math.ceil(Math.hypot(dx, dz) / KIJKSTAP_M));
    let [y, deel] = [van.y, van.deel];
    for (let i = 1; i <= delen; i++) {
      const t = i / delen;
      const [x, z] = [van.x + dx * t, van.z + dz * t];
      const cel = cellen.bij(vakVan(x), vakVan(z));
      if (!cel) return false;
      const grond = ondergrond(x, z, y, deel, deuren);
      if (!grond || !pas(x, z, grond, LOOPSTRAAL_M - 0.02, deuren, true)) return false;
      if (mag && !mag(grond.deel)) return false;
      // Een trap op of af gaat bij het begin of eind, niet over de zijkant.
      if (grond.deel !== deel && (isTrap(deel) || isTrap(grond.deel)) && Math.abs(grond.y - y) > ZIJKANT_M) return false;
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
          if (open(punt, naar) || vrij(punt, naar, () => true)) uit.push({ naar, meters: Math.hypot(vlak, naar.y - punt.y), extra: 0 });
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
    return grond && { ...leeg, x, y: grond.y, z, deel: grond.deel };
  };

  return { bij, opPlek, vrij, buren: (punt) => (punt.buren ??= zoekBuren(punt)) };
}
