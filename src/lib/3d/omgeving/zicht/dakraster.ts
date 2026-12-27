import type * as THREE from 'three';
import { aantalHoeken, hoekVan } from '../pand/hoeken';

/** Om de zoveel meter weten we hoe hoog het dak is. */
export const RASTER_M = 2;
/** Een punt ligt hooguit een halve diagonaal van een rasterpunt, en van de rand is een hele diagonaal af; de rest is speling. */
export const SPELING_M = RASTER_M / Math.SQRT2;
/** Groter wordt een raster niet; een tegel is hooguit een paar honderd meter breed. */
const HOOGSTENS = 700;
/** Hoogte staat in decimeters in een klein getal; dat scheelt de helft aan geheugen. */
const [PER_M, OPEN] = [10, -32768];
/** Een vlak dat minder dan dit naar boven kijkt, is een muur. */
const DAK = 0.2;

/** Daken van bovenaf gezien, in de meters van de tegel. In decimeters, met `OPEN` waar geen dak is. */
export interface Dakraster {
  x: number;
  z: number;
  breed: number;
  diep: number;
  /** Het hoogste dak, in meters. */
  hoogst: number;
  hoog: Int16Array;
}

type Ruw = Omit<Dakraster, 'hoogst'>;
type Hoek = readonly [x: number, y: number, z: number];

function leesHoeken(vorm: THREE.BufferGeometry, begin: number): readonly [Hoek, Hoek, Hoek] {
  const plek = vorm.getAttribute('position');
  const lees = (k: number): Hoek => {
    const hoek = hoekVan(vorm, begin + k);
    return [plek.getX(hoek), plek.getY(hoek), plek.getZ(hoek)];
  };
  return [lees(0), lees(1), lees(2)];
}

/** Zet de hoogte van één driehoek op elk rasterpunt eronder; het hoogste dak wint. */
function tekenDak(raster: Ruw, [a, b, c]: readonly [Hoek, Hoek, Hoek]) {
  const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  if (Math.abs(ny) < DAK * Math.hypot(nx, ny, nz) || ny === 0) return;
  const naar = (waarde: number, begin: number) => (waarde - begin) / RASTER_M;
  const [i0, i1] = [Math.ceil(naar(Math.min(a[0], b[0], c[0]), raster.x)), Math.floor(naar(Math.max(a[0], b[0], c[0]), raster.x))];
  const [j0, j1] = [Math.ceil(naar(Math.min(a[2], b[2], c[2]), raster.z)), Math.floor(naar(Math.max(a[2], b[2], c[2]), raster.z))];
  for (let j = Math.max(0, j0); j <= Math.min(raster.diep - 1, j1); j++) {
    for (let i = Math.max(0, i0); i <= Math.min(raster.breed - 1, i1); i++) {
      const [px, pz] = [raster.x + i * RASTER_M - a[0], raster.z + j * RASTER_M - a[2]];
      const [s, t] = [(vx * pz - vz * px) / ny, (uz * px - ux * pz) / ny];
      if (s < 0 || t < 0 || s + t > 1) continue;
      const nummer = j * raster.breed + i;
      raster.hoog[nummer] = Math.max(raster.hoog[nummer]!, Math.floor((a[1] + s * uy + t * vy) * PER_M));
    }
  }
}

/** Haalt rondom een rasterstap van de rand af, ook schuin. Wat overblijft, blijft dicht als je oog tot `SPELING_M` opzij gaat. */
function maakKleiner({ breed, diep, hoog }: Ruw): Int16Array {
  const op = (i: number, j: number) => (i < 0 || j < 0 || i >= breed || j >= diep ? OPEN : hoog[j * breed + i]!);
  return hoog.map((eigen, nummer) => {
    const [i, j] = [nummer % breed, Math.floor(nummer / breed)];
    if (eigen === OPEN) return OPEN;
    let laagst = eigen;
    for (let k = 1; k < 9; k += 2) laagst = Math.min(laagst, op(i - 1 + (k % 3), j - 1 + Math.floor(k / 3)));
    return laagst;
  });
}

/** Alle daken van een aangeklede tegel. `teltMee` laat weg wat doorzichtig kan zijn of los op een dak staat. */
export function maakDakraster(vorm: THREE.BufferGeometry, teltMee: (begin: number) => boolean): Dakraster | null {
  if (aantalHoeken(vorm) === 0) return null;
  if (!vorm.boundingBox) vorm.computeBoundingBox();
  const { min, max } = vorm.boundingBox!;
  const [breed, diep] = [min.x - max.x, min.z - max.z].map((maat) => Math.ceil(-maat / RASTER_M) + 1) as [number, number];
  if (!(breed <= HOOGSTENS && diep <= HOOGSTENS)) return null;
  const raster = { x: min.x, z: min.z, breed, diep, hoog: new Int16Array(breed * diep).fill(OPEN) };
  for (let i = 0; i < aantalHoeken(vorm); i += 3) if (teltMee(i)) tekenDak(raster, leesHoeken(vorm, i));
  const hoog = maakKleiner(raster);
  return { ...raster, hoog, hoogst: hoog.reduce((top, dak) => Math.max(top, dak), OPEN) / PER_M };
}

/** Hoogte van het dak op deze plek, of min oneindig. */
export function dakOp({ x, z, breed, diep, hoog }: Dakraster, px: number, pz: number): number {
  const i = Math.round((px - x) / RASTER_M);
  const j = Math.round((pz - z) / RASTER_M);
  const dak = i < 0 || j < 0 || i >= breed || j >= diep ? OPEN : hoog[j * breed + i]!;
  return dak === OPEN ? -Infinity : dak / PER_M;
}
