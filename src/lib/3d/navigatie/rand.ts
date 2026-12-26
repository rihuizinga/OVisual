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

/** De zijden van een rand die door één rij vakken lopen, als ax, az, bx, bz. */
export type Zijden = Float64Array;

/** Verdeelt de zijden over rijen van een vak breed: voor een plek in die rij tellen alleen deze zijden mee. */
export function perRij(rand: Rand, rijVan: (z: number) => number): (rij: number) => Zijden {
  const rijen = new Map<number, number[]>();
  const n = rand.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + n - 2) % n;
    const [ax, az, bx, bz] = [rand[j]!, rand[j + 1]!, rand[i]!, rand[i + 1]!];
    for (let rij = rijVan(Math.min(az, bz)); rij <= rijVan(Math.max(az, bz)); rij++) {
      const al = rijen.get(rij);
      if (al) al.push(ax, az, bx, bz);
      else rijen.set(rij, [ax, az, bx, bz]);
    }
  }
  const klaar = new Map<number, Zijden>();
  return (rij) => {
    const al = klaar.get(rij) ?? Float64Array.from(rijen.get(rij) ?? []);
    klaar.set(rij, al);
    return al;
  };
}

/** Hetzelfde antwoord als `inRand`, maar dan met alleen de zijden van deze rij. */
export function inZijden(zijden: Zijden, x: number, z: number): boolean {
  let binnen = false;
  for (let i = 0; i < zijden.length; i += 4) {
    const az = zijden[i + 1]!;
    const bz = zijden[i + 3]!;
    if (bz > z === az > z) continue;
    const bx = zijden[i + 2]!;
    if (x < ((zijden[i]! - bx) * (z - bz)) / (az - bz) + bx) binnen = !binnen;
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
