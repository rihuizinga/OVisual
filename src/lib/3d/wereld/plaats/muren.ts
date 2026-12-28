import type * as THREE from 'three';
import type { Plaats } from '../typen';

/** Zo groot zijn de blokken waarin we de vlakken bewaren. */
const BLOK_M = 1;
/** Blokken liggen per groep van vier bij vier bij vier in het geheugen. */
const [PER_GROEP, KANT] = [64, 4];
const BREED = 4096;
const HELFT = BREED / 2;
/** Bijna evenwijdig aan een vlak raak je het niet. */
const KLEIN = 1e-9;

/** Hoe ver je vanaf een plek die kant op komt voor de eerste muur, hooguit `ver`. `richting` heeft lengte 1. */
export type Vrij = (van: Plaats, richting: Plaats, ver: number) => number;

/** Een rij getallen die vanzelf groeit. */
function maakRij<T extends Float32Array | Int32Array>(maak: (lengte: number) => T) {
  let rij = maak(4096);
  let lengte = 0;
  return {
    bij: (n: number) => rij[n]!,
    lengte: () => lengte,
    voegToe(...getallen: number[]) {
      if (lengte + getallen.length > rij.length) {
        const groter = maak(rij.length * 2);
        groter.set(rij);
        rij = groter;
      }
      for (const getal of getallen) rij[lengte++] = getal;
    },
  };
}

/** Afstand tot driehoek `n`, of oneindig als de lijn erlangs gaat. */
function raak(get: (n: number) => number, n: number, van: Plaats, { x: rx, y: ry, z: rz }: Plaats): number {
  const p = n * 9;
  const [ux, uy, uz, vx, vy, vz] = [get(p + 3), get(p + 4), get(p + 5), get(p + 6), get(p + 7), get(p + 8)];
  const [hx, hy, hz] = [ry * vz - rz * vy, rz * vx - rx * vz, rx * vy - ry * vx];
  const det = ux * hx + uy * hy + uz * hz;
  if (Math.abs(det) < KLEIN) return Infinity;
  const [sx, sy, sz] = [van.x - get(p), van.y - get(p + 1), van.z - get(p + 2)];
  const u = (sx * hx + sy * hy + sz * hz) / det;
  if (u < 0 || u > 1) return Infinity;
  const [qx, qy, qz] = [sy * uz - sz * uy, sz * ux - sx * uz, sx * uy - sy * ux];
  const v = (rx * qx + ry * qy + rz * qz) / det;
  if (v < 0 || u + v > 1) return Infinity;
  const ver = (vx * qx + vy * qy + vz * qz) / det;
  return ver > 0 ? ver : Infinity;
}

/** Bewaart de vlakken van een gebouw precies zoals ze getekend zijn, zodat de camera weet waar een muur echt staat. */
export function maakMuren() {
  /** Per driehoek een hoek en twee zijden. */
  const vorm = maakRij((lengte) => new Float32Array(lengte));
  /** Steeds een driehoek en waar de volgende van dit blok staat. */
  const ketting = maakRij((lengte) => new Int32Array(lengte));
  const groepen = new Map<number, Int32Array>();
  let laatste = -1;

  const sleutel = (i: number, j: number, k: number) => ((j + HELFT) * BREED + (k + HELFT)) * BREED + (i + HELFT);
  const groepVan = (i: number, j: number, k: number) =>
    groepen.get(sleutel(Math.floor(i / KANT), Math.floor(j / KANT), Math.floor(k / KANT)));
  const inGroep = (i: number, j: number, k: number) => ((j & 3) * KANT + (k & 3)) * KANT + (i & 3);

  function inBlok(i: number, j: number, k: number, van: Plaats, richting: Plaats): number {
    let dichtst = Infinity;
    for (let n = groepVan(i, j, k)?.[inGroep(i, j, k)] ?? 0; n > 0; n = ketting.bij((n - 1) * 2 + 1)) {
      dichtst = Math.min(dichtst, raak(vorm.bij, ketting.bij((n - 1) * 2), van, richting));
    }
    return dichtst;
  }

  const vrij: Vrij = (van, richting, ver) => {
    const as = (start: number, r: number) => {
      const blok = Math.floor(start / BLOK_M);
      const stap = r < 0 ? -1 : 1;
      const deel = Math.abs(r) < KLEIN ? Infinity : BLOK_M / Math.abs(r);
      const eerst = deel === Infinity ? Infinity : ((stap > 0 ? blok + 1 : blok) * BLOK_M - start) / r;
      return { blok, stap, deel, eerst };
    };
    const [x, y, z] = [as(van.x, richting.x), as(van.y, richting.y), as(van.z, richting.z)];
    for (;;) {
      const uit = Math.min(x.eerst, y.eerst, z.eerst);
      const raakt = inBlok(x.blok, y.blok, z.blok, van, richting);
      // Een vlak steekt vaak door meer blokken; pas in het blok waar je het raakt, is het zeker het eerste.
      if (raakt <= uit + 0.001) return Math.min(ver, raakt);
      if (uit >= ver) return ver;
      const volgende = x.eerst === uit ? x : y.eerst === uit ? y : z;
      volgende.blok += volgende.stap;
      volgende.eerst += volgende.deel;
    }
  };

  return {
    vrij,
    /** Begint een nieuwe driehoek; daarna zegt `raaktBlok` door welke plekken hij loopt. */
    zet(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
      laatste = vorm.lengte() / 9;
      vorm.voegToe(a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, c.x - a.x, c.y - a.y, c.z - a.z);
    },
    raaktBlok(x: number, y: number, z: number) {
      const [i, j, k] = [Math.floor(x / BLOK_M), Math.floor(y / BLOK_M), Math.floor(z / BLOK_M)];
      const naam = sleutel(Math.floor(i / KANT), Math.floor(j / KANT), Math.floor(k / KANT));
      let groep = groepen.get(naam);
      if (!groep) groepen.set(naam, (groep = new Int32Array(PER_GROEP)));
      const plek = inGroep(i, j, k);
      const eerder = groep[plek]!;
      if (eerder > 0 && ketting.bij((eerder - 1) * 2) === laatste) return;
      ketting.voegToe(laatste, eerder);
      groep[plek] = ketting.lengte() / 2;
    },
    omvang: () => ({ vlakken: vorm.lengte() / 9, verwijzingen: ketting.lengte() / 2, groepen: groepen.size }),
  };
}
