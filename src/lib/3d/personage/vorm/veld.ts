/** Afstand tot een oppervlak; negatief is binnen. Lichaam, haar en kleding zijn zachte optelsommen van deze velden. */
export type Veld = (x: number, y: number, z: number) => number;
export type V3 = readonly [number, number, number];

export const klem = (waarde: number, van = 0, tot = 1) => Math.min(tot, Math.max(van, waarde));
export const meng = (a: number, b: number, t: number) => a + (b - a) * t;
/** Zachte overgang van 0 naar 1 tussen `van` en `tot`; mag ook aflopen. */
export function glij(van: number, tot: number, waarde: number): number {
  const t = klem((waarde - van) / (tot - van));
  return t * t * (3 - 2 * t);
}
/** Heuvel met hoogte 1 rond `midden`. */
export const heuvel = (waarde: number, midden: number, breedte: number) => Math.exp(-(((waarde - midden) / breedte) ** 2));

export const bol =
  ([cx, cy, cz]: V3, straal: number): Veld =>
  (x, y, z) =>
    Math.hypot(x - cx, y - cy, z - cz) - straal;

export const ellips =
  ([cx, cy, cz]: V3, [rx, ry, rz]: V3): Veld =>
  (x, y, z) => {
    const [dx, dy, dz] = [(x - cx) / rx, (y - cy) / ry, (z - cz) / rz];
    const ver = Math.hypot(dx, dy, dz);
    const helling = Math.hypot(dx / rx, dy / ry, dz / rz);
    return helling < 1e-9 ? -Math.min(rx, ry, rz) : (ver * (ver - 1)) / helling;
  };

/** Ronde staaf die van `ra` naar `rb` verloopt. */
export function staaf(a: V3, b: V3, ra: number, rb = ra): Veld {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const lengte2 = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
    const t = klem((px * bx + py * by + pz * bz) / lengte2);
    return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - ra - (rb - ra) * t;
  };
}

const zacht = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/** Laat vormen in elkaar overlopen; `k` is hoe breed de overgang is. */
export function smelt(k: number, ...velden: Veld[]): Veld {
  const [eerste, ...rest] = velden;
  return (x, y, z) => {
    let uit = eerste!(x, y, z);
    for (const veld of rest) uit = zacht(uit, veld(x, y, z), k);
    return uit;
  };
}

/** Haalt `weg` zacht uit `veld`. */
export const hap =
  (k: number, veld: Veld, weg: Veld): Veld =>
  (x, y, z) =>
    -zacht(-veld(x, y, z), weg(x, y, z), k);

/** Allebei de kanten van het lijf: rekent met |x|. */
export const spiegel =
  (veld: Veld): Veld =>
  (x, y, z) =>
    veld(Math.abs(x), y, z);

/** Afstand van `van` in richting `r` tot de buitenkant van het veld, van buiten naar binnen gezocht. */
export function tast(veld: Veld, van: V3, r: V3, ver: number): number {
  let t = ver;
  for (let i = 0; i < 40 && t > 0; i++) {
    const d = veld(van[0] + r[0] * t, van[1] + r[1] * t, van[2] + r[2] * t);
    if (d < 2e-4) break;
    t -= d * 0.85;
  }
  return Math.max(t, 0);
}

/** Hoeveel licht er bij een plek komt: 1 is vrij, lager zit in een plooi of oksel. */
export function open(veld: Veld, p: V3, n: V3): number {
  let dicht = 0;
  for (const [stap, telt] of [
    [0.02, 0.9],
    [0.05, 0.6],
    [0.1, 0.35],
  ] as const) {
    dicht += (Math.max(0, stap - veld(p[0] + n[0] * stap, p[1] + n[1] * stap, p[2] + n[2] * stap)) / stap) * telt;
  }
  return klem(1 - dicht * 0.55, 0.25);
}
