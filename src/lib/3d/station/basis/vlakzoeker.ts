import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';

const BAND_M = 3;
/** Bij minder hoeken is gewoon rekenen sneller dan opzoeken. */
const VEEL_HOEKEN = 8;

interface Omtrek {
  x: readonly [number, number];
  z: readonly [number, number];
  /** Per band van een paar meter alleen de randen die daar doorheen lopen. */
  banden: [Punt, Punt][][] | null;
}

const bekend = new WeakMap<readonly Punt[], Omtrek>();

function meet(vlak: readonly Punt[]): Omtrek {
  const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
  const z = [Math.min(...zs), Math.max(...zs)] as const;
  const omtrek: Omtrek = { x: [Math.min(...xs), Math.max(...xs)], z, banden: null };
  if (vlak.length < VEEL_HOEKEN) return omtrek;
  const band = (hoogte: number) => Math.floor((hoogte - z[0]) / BAND_M);
  const banden: [Punt, Punt][][] = Array.from({ length: band(z[1]) + 1 }, () => []);
  vlak.forEach((a, i) => {
    const b = vlak[(i + vlak.length - 1) % vlak.length]!;
    for (let k = band(Math.min(a[1], b[1])); k <= band(Math.max(a[1], b[1])); k++) banden[k]!.push([a, b]);
  });
  return { ...omtrek, banden };
}

/** Zelfde antwoord als `ligtIn`, maar onthoudt de omtrek. Voor vlakken met veel hoeken die vaak gevraagd worden en niet veranderen. */
export function ligtBinnen(punt: Punt, vlak: readonly Punt[]): boolean {
  let omtrek = bekend.get(vlak);
  if (!omtrek) bekend.set(vlak, (omtrek = meet(vlak)));
  const [[x, z], { x: [x0, x1], z: [z0, z1], banden }] = [punt, omtrek];
  if (x < x0 || x > x1 || z < z0 || z > z1) return false;
  if (!banden) return ligtIn(punt, vlak);
  let binnen = false;
  for (const [[ax, az], [bx, bz]] of banden[Math.floor((z - z0) / BAND_M)]!) {
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) binnen = !binnen;
  }
  return binnen;
}
