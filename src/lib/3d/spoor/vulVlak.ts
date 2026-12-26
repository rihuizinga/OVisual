import type { Punt } from './spoorpad';

/** Een raster over een stuk wereld: links boven begint het, met `breed` bij `hoog` vakjes van `cel` meter. */
export interface Raster {
  x: number;
  z: number;
  cel: number;
  breed: number;
  hoog: number;
}

/** Het raster dat een rechthoek in meters bedekt. */
export const maakRaster = ([x1, z1, x2, z2]: readonly [number, number, number, number], cel: number): Raster =>
  ({ x: x1, z: z1, cel, breed: Math.ceil((x2 - x1) / cel), hoog: Math.ceil((z2 - z1) / cel) });

/** Vult per rij alle vakjes tussen twee randen van de vorm; gaten tellen vanzelf mee als opening. */
export function vulVlak(ringen: readonly (readonly Punt[])[], raster: Raster, zet: (i: number, k: number) => void) {
  const zs = (ringen[0] ?? []).map(([, z]) => z);
  const rij = (z: number) => Math.floor((z - raster.z) / raster.cel);
  for (let k = Math.max(0, rij(Math.min(...zs))); k <= Math.min(raster.hoog - 1, rij(Math.max(...zs))); k++) {
    const z = (k + 0.5) * raster.cel + raster.z;
    const snedes: number[] = [];
    for (const ring of ringen) {
      ring.forEach(([ax, az], n) => {
        const [bx, bz] = ring[(n + 1) % ring.length]!;
        if (az > z !== bz > z) snedes.push(ax + ((z - az) / (bz - az)) * (bx - ax));
      });
    }
    snedes.sort((a, b) => a - b);
    for (let n = 0; n + 1 < snedes.length; n += 2) {
      const tot = Math.min(raster.breed - 1, Math.floor((snedes[n + 1]! - raster.x) / raster.cel));
      for (let i = Math.max(0, Math.floor((snedes[n]! - raster.x) / raster.cel)); i <= tot; i++) zet(i, k);
    }
  }
}
