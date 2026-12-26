import type { Punt } from '../spoor/spoorpad';

/** Omtrek van een vlak als x, z, x, z: veel sneller dan losse punten. */
export type Rand = Float64Array;

export const naarRand = (vlak: readonly Punt[]): Rand => Float64Array.from(vlak.flatMap(([x, z]) => [x, z]));

export function inRand(rand: Rand, x: number, z: number): boolean {
  let binnen = false;
  const n = rand.length;
  let [ax, az] = [rand[n - 2]!, rand[n - 1]!];
  for (let i = 0; i < n; i += 2) {
    const bx = rand[i]!;
    const bz = rand[i + 1]!;
    if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) binnen = !binnen;
    ax = bx;
    az = bz;
  }
  return binnen;
}

/** Kleinste afstand in het kwadraat van een punt tot de rand. */
export function totRand2(rand: Rand, x: number, z: number): number {
  let kleinst = Infinity;
  const n = rand.length;
  let [ax, az] = [rand[n - 2]!, rand[n - 1]!];
  for (let i = 0; i < n; i += 2) {
    const [bx, bz] = [rand[i]!, rand[i + 1]!];
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    kleinst = Math.min(kleinst, (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2);
    [ax, az] = [bx, bz];
  }
  return kleinst;
}

/** Snelle vraag of een plek in een van deze vlakken ligt. */
export function maakVlakvraag(vlakken: readonly (readonly Punt[])[]): (x: number, z: number) => boolean {
  const randen = vlakken.map((vlak) => {
    const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
    return { rand: naarRand(vlak), links: Math.min(...xs), rechts: Math.max(...xs), boven: Math.min(...zs), onder: Math.max(...zs) };
  });
  return (x, z) => randen.some(({ rand, links, rechts, boven, onder }) =>
    x >= links && x <= rechts && z >= boven && z <= onder && inRand(rand, x, z));
}
