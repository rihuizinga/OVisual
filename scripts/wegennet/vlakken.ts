import type { Plek } from './stroken.ts';

const VAK_M = 20;

function ligtIn([x, z]: Plek, ringen: readonly Plek[][]): boolean {
  let binnen = false;
  for (const ring of ringen) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [[ax, az], [bx, bz]] = [ring[i]!, ring[j]!];
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) binnen = !binnen;
    }
  }
  return binnen;
}

/** Zoekt snel of een plek in een van de vlakken ligt. */
export function maakVlakzoeker(vlakken: readonly Plek[][][]) {
  const vakken = new Map<string, Plek[][][]>();
  for (const vlak of vlakken) {
    const [xs, zs] = [0, 1].map((as) => vlak[0]!.map((punt) => Math.floor(punt[as]! / VAK_M))) as [number[], number[]];
    for (let i = Math.min(...xs); i <= Math.max(...xs); i++) {
      for (let j = Math.min(...zs); j <= Math.max(...zs); j++) {
        const sleutel = `${i}_${j}`;
        vakken.set(sleutel, [...(vakken.get(sleutel) ?? []), vlak]);
      }
    }
  }
  const bij = ([x, z]: Plek) => vakken.get(`${Math.floor(x / VAK_M)}_${Math.floor(z / VAK_M)}`) ?? [];
  return (plek: Plek) => bij(plek).some((vlak) => ligtIn(plek, vlak));
}
