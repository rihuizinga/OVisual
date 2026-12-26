import type { Rand } from './rand';

/** Vakken van een meter: klein genoeg voor een gangpad, groot genoeg om snel te zoeken. */
export const VAK_M = 1;

export const vakVan = (meters: number): number => Math.floor(meters / VAK_M);
export const sleutel = (ix: number, iz: number): number => (ix + 32768) * 65536 + iz + 32768;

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
      for (let ix = Math.ceil(snijpunten[i]! / VAK_M - 0.5); (ix + 0.5) * VAK_M < snijpunten[i + 1]!; ix++) zet(ix, iz);
    }
  }
}

/** Wat er in een vak nog te meten valt: de omtrek van de vloer, en gaten die hier liggen. */
export interface Randwerk {
  readonly omtrek: boolean;
  readonly gaten: readonly Rand[];
}

/** Verreweg de meeste randvakken hebben alleen een omtrek; die delen dit ene ding. */
const ALLEEN_OMTREK: Randwerk = { omtrek: true, gaten: [] };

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
  randvakken(vlak, (ix, iz) => {
    const vak = uit.get(sleutel(ix, iz));
    if (vak) vak.rand = ALLEEN_OMTREK;
    else uit.set(sleutel(ix, iz), { ix, iz, rand: ALLEEN_OMTREK });
  });
  for (const gat of gaten) {
    const zet = (ix: number, iz: number) => {
      const vak = uit.get(sleutel(ix, iz));
      if (!vak) return;
      const { omtrek, gaten: eerder } = vak.rand ?? { omtrek: false, gaten: [] };
      if (eerder.at(-1) !== gat) vak.rand = { omtrek, gaten: [...eerder, gat] };
    };
    binnenvakken(gat, zet);
    randvakken(gat, zet);
  }
  return [...uit.values()];
}
