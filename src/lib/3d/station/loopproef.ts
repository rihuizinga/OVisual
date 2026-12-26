import { ligtIn } from '../spoor/wereld';
import type { Punt } from '../spoor/spoorpad';
import type { Plaats, Vloersoort } from '../wereld/typen';
import type { Stationswereld } from './typen';

const STAP_M = 0.3;
const LIJF_M = 0.22;
const OPSTAP_M = 0.45;
const RAND: readonly Punt[] = [
  [0, 0],
  [LIJF_M, 0],
  [-LIJF_M, 0],
  [0, LIJF_M],
  [0, -LIJF_M],
];

const VAK_M = 3;

/** Verdeelt vlakken over vakken, zodat we per stap alleen hoeven te kijken naar wat in de buurt ligt. */
function perVak<T extends { vlak: readonly Punt[] }>(delen: readonly T[]) {
  const vakken = new Map<string, T[]>();
  for (const deel of delen) {
    const [xs, zs] = [deel.vlak.map(([x]) => x), deel.vlak.map(([, z]) => z)];
    const van = (reeks: number[]) => Math.floor((Math.min(...reeks) - 0.3) / VAK_M);
    const tot = (reeks: number[]) => Math.floor((Math.max(...reeks) + 0.3) / VAK_M);
    for (let i = van(xs); i <= tot(xs); i++) {
      for (let k = van(zs); k <= tot(zs); k++) {
        const vak = `${i} ${k}`;
        vakken.set(vak, [...(vakken.get(vak) ?? []), deel]);
      }
    }
  }
  return (x: number, z: number) => vakken.get(`${Math.floor(x / VAK_M)} ${Math.floor(z / VAK_M)}`) ?? [];
}

/**
 * Loopt vanaf een plek alle kanten op, stap voor stap, zoals een reiziger dat kan. Alleen voor controles: zo weten we
 * zeker dat elke trap ergens uitkomt en dat er niets in de weg staat.
 */
export function verken(station: Stationswereld, begin: Plaats, zonder: readonly Vloersoort[] = [], bereik = 95) {
  const vloeren = perVak(station.vloeren.filter(({ soort, open }) => !zonder.includes(soort) && (open?.() ?? true)));
  const hindernissen = perVak(station.hindernissen);
  const vrij = (x: number, y: number, z: number) =>
    !hindernissen(x, z).some(
      ({ van, tot, vlak }) => van < y + 1.7 && tot > y + 0.3 && RAND.some(([dx, dz]) => ligtIn([x + dx, z + dz], vlak)),
    );
  /** Hoogtes waarop je op deze plek kunt staan; onthouden, want elke plek komt vier keer langs. */
  const bekend = new Map<string, number[]>();
  const hoogtes = (i: number, k: number) => {
    const id = `${i} ${k}`;
    const al = bekend.get(id);
    if (al) return al;
    const [x, z] = [begin.x + i * STAP_M, begin.z + k * STAP_M];
    const nieuw = vloeren(x, z)
      .filter(({ vlak, gaten }) => ligtIn([x, z], vlak) && !gaten?.some((gat) => ligtIn([x, z], gat)))
      .map(({ hoogte }) => hoogte(x, z))
      .filter((y) => vrij(x, y, z));
    bekend.set(id, nieuw);
    return nieuw;
  };
  const sleutel = (i: number, k: number, y: number) => `${i} ${k} ${Math.round(y / OPSTAP_M)}`;
  const gezien = new Map<string, number>();
  const rij: [number, number, number][] = [[0, 0, begin.y]];
  for (let wijzer = 0; wijzer < rij.length; wijzer++) {
    const [i, k, y] = rij[wijzer]!;
    for (const [di, dk] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const [ni, nk] = [i + di, k + dk];
      if (Math.hypot(ni, nk) * STAP_M > bereik) continue;
      for (const h of hoogtes(ni, nk)) {
        const id = sleutel(ni, nk, h);
        if (gezien.has(id) || Math.abs(h - y) > OPSTAP_M) continue;
        gezien.set(id, h);
        rij.push([ni, nk, h]);
      }
    }
  }
  return {
    aantal: rij.length,
    /** Is er binnen een halve meter van deze plek gelopen, op dezelfde hoogte? */
    komtBij({ x, y, z }: Plaats): boolean {
      const [i, k] = [Math.round((x - begin.x) / STAP_M), Math.round((z - begin.z) / STAP_M)];
      return [-1, 0, 1].some((di) =>
        [-1, 0, 1].some((dk) => [-1, 0, 1].some((dy) => Math.abs((gezien.get(sleutel(i + di, k + dk, y + dy * 0.3)) ?? 1e9) - y) < 0.4)),
      );
    },
  };
}
