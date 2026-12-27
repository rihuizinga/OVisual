import { perRij, type Rand, type Zijden } from './rand';

/** Vakken van een meter: klein genoeg voor een gangpad, groot genoeg om snel te zoeken. */
export const VAK_M = 1;

/** Met `| 0` is het echt een geheel getal. Anders krijgt elk nummer in tienduizenden vakken een eigen stukje geheugen. */
export const vakVan = (meters: number): number => Math.floor(meters / VAK_M) | 0;
/** Zoveel schelen de sleutels van twee vakken naast elkaar in x; in z schelen ze één. */
const RIJ = 65536;
export const sleutel = (ix: number, iz: number): number => (ix + RIJ / 2) * RIJ + iz + RIJ / 2;

/** Dezelfde vakken met `ver` vakken eromheen. Eerst de ene kant op en dan de andere: veel minder zoeken dan een vierkant per vak. */
export function verbreed(vakken: Iterable<number>, ver: number): Set<number> {
  const [strook, uit] = [new Set<number>(), new Set<number>()];
  for (const vak of vakken) for (let d = -ver; d <= ver; d++) strook.add(vak + d);
  for (const vak of strook) for (let d = -ver; d <= ver; d++) uit.add(vak + d * RIJ);
  return uit;
}

/** Vakken waar de rand doorheen loopt, ruim genomen. */
function randvakken(rand: Rand, zet: (ix: number, iz: number) => void): void {
  const n = rand.length;
  for (let i = 0; i < n; i += 2) {
    const [ax, az, bx, bz] = [rand[i]!, rand[i + 1]!, rand[(i + 2) % n]!, rand[(i + 3) % n]!];
    const stappen = Math.max(1, Math.ceil((Math.hypot(bx - ax, bz - az) / VAK_M) * 2));
    for (let s = 0; s <= stappen; s++) {
      const [x, z] = [ax + ((bx - ax) * s) / stappen, az + ((bz - az) * s) / stappen];
      // Een rand die net een hoek afsnijdt, telt ook voor het vak ernaast.
      for (const dx of [-0.26, 0.26]) for (const dz of [-0.26, 0.26]) zet(vakVan(x + dx * VAK_M), vakVan(z + dz * VAK_M));
    }
  }
}

/** Vakken die helemaal binnen de rand liggen, per rij tussen de snijpunten. */
function binnenvakken(rand: Rand, zet: (ix: number, iz: number) => void): void {
  const zs = rand.filter((_, i) => i % 2 === 1);
  for (let iz = vakVan(Math.min(...zs)); iz <= vakVan(Math.max(...zs)); iz++) {
    const z = (iz + 0.5) * VAK_M;
    const snijpunten: number[] = [];
    for (let i = 0; i < rand.length; i += 2) {
      const [ax, az, bx, bz] = [rand[i]!, rand[i + 1]!, rand[(i + 2) % rand.length]!, rand[(i + 3) % rand.length]!];
      if (az > z !== bz > z) snijpunten.push(ax + ((bx - ax) * (z - az)) / (bz - az));
    }
    snijpunten.sort((a, b) => a - b);
    for (let i = 0; i + 1 < snijpunten.length; i += 2) {
      for (let ix = Math.ceil(snijpunten[i]! / VAK_M - 0.5) | 0; (ix + 0.5) * VAK_M < snijpunten[i + 1]!; ix++) zet(ix, iz);
    }
  }
}

/** Wat er in een vak nog te meten valt: de omtrek van de vloer, en gaten die hier liggen. */
export interface Randwerk {
  /** Null als de omtrek hier niet loopt. */
  readonly omtrek: Zijden | null;
  readonly gaten: readonly Zijden[];
}

/** Vakken op dezelfde rij met alleen een omtrek delen één ding. */
function maakOmtrek(vlak: Rand): (iz: number) => Randwerk {
  const zijden = perRij(vlak, vakVan);
  const rijen = new Map<number, Randwerk>();
  return (iz) => {
    const al = rijen.get(iz) ?? { omtrek: zijden(iz), gaten: GEEN };
    rijen.set(iz, al);
    return al;
  };
}

const GEEN: readonly Zijden[] = [];

export interface Vak {
  ix: number;
  iz: number;
  /** Null als het vak helemaal binnen de vorm valt. */
  rand: Randwerk | null;
}

/** Elk vak dat de vorm raakt, met alleen het werk dat daar nodig is. */
export function vakkenVan(vlak: Rand, gaten: readonly Rand[]): Vak[] {
  const uit = new Map<number, Vak>();
  binnenvakken(vlak, (ix, iz) => uit.set(sleutel(ix, iz), { ix, iz, rand: null }));
  const omtrekOp = maakOmtrek(vlak);
  randvakken(vlak, (ix, iz) => {
    const vak = uit.get(sleutel(ix, iz));
    if (vak) vak.rand = omtrekOp(iz);
    else uit.set(sleutel(ix, iz), { ix, iz, rand: omtrekOp(iz) });
  });
  for (const gat of gaten) {
    const zijden = perRij(gat, vakVan);
    const zet = (ix: number, iz: number) => {
      const vak = uit.get(sleutel(ix, iz));
      if (!vak) return;
      const { omtrek, gaten: eerder } = vak.rand ?? { omtrek: null, gaten: GEEN };
      const hier = zijden(iz);
      if (eerder.at(-1) !== hier) vak.rand = { omtrek, gaten: [...eerder, hier] };
    };
    binnenvakken(gat, zet);
    randvakken(gat, zet);
  }
  return [...uit.values()];
}
