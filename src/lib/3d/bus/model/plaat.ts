import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { verf, type Verf, type Vorm } from '../../station/basis/vormen';

/** Zijwand: een omtrek van (z, y) met gaten, met de buitenkant op `x`. Links en rechts zijn `kant` -1 en 1. */
export function wand(
  omtrek: readonly Punt[], gaten: readonly (readonly Punt[])[], x: number, dik: number, kant: 1 | -1, stijl: Verf,
): Vorm {
  const punten = (lijst: readonly Punt[]) => lijst.map(([z, y]) => new THREE.Vector2(z, y));
  const vlak = new THREE.Shape(punten(omtrek));
  vlak.holes.push(...gaten.map((gat) => new THREE.Path(punten(gat))));
  const vorm = new THREE.ExtrudeGeometry(vlak, { depth: dik, bevelEnabled: false });
  // Van (z, y, dikte) naar (x, y, z).
  const plek = vorm.getAttribute('position');
  for (let i = 0; i < plek.count; i++) plek.setXYZ(i, kant * (x - plek.getZ(i)), plek.getY(i), plek.getX(i));
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

export const vak = (z0: number, z1: number, y0: number, y1: number): Punt[] => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];

/** Een band langs de zijkant, met inkepingen van onderaf voor de deuren. */
export const bandMetDeuren = (
  [z0, z1]: Punt, [y0, y1]: Punt, deuren: readonly { van: number; tot: number }[], hoog: number,
): Punt[] => [
  [z0, y0],
  ...deuren.flatMap(({ van, tot }): Punt[] => [[van, y0], [van, hoog], [tot, hoog], [tot, y0]]),
  [z1, y0], [z1, y1], [z0, y1],
];

/** Rechthoek met ronde hoeken, voor ruiten. */
export function rondVak(z0: number, z1: number, y0: number, y1: number, r: number): Punt[] {
  const hoeken: [number, number, number][] = [[z1 - r, y1 - r, 0], [z0 + r, y1 - r, 1], [z0 + r, y0 + r, 2], [z1 - r, y0 + r, 3]];
  return hoeken.flatMap(([mz, my, kwart]) => [0, 1, 2, 3].map((i): Punt => {
    const hoek = ((kwart + i / 3) * Math.PI) / 2;
    return [mz + r * Math.cos(hoek), my + r * Math.sin(hoek)];
  }));
}

/** Eén laag van een mantel: op welke hoogte, en hoe de omtrek daar verschuift. */
export interface Laag {
  y: number;
  plek: (punt: Punt) => Punt;
}

/** Spant een vel over dezelfde omtrek (x, z) op verschillende hoogtes, zoals een neus of een dak. */
export function mantel(omtrek: readonly Punt[], lagen: readonly Laag[], stijl: Verf): Vorm {
  const vorm = new THREE.BufferGeometry();
  const punten = lagen.flatMap(({ y, plek }) => omtrek.flatMap((punt) => {
    const [x, z] = plek(punt);
    return [x, y, z];
  }));
  const [n, index]: [number, number[]] = [omtrek.length, []];
  for (let laag = 0; laag < lagen.length - 1; laag++) {
    for (let i = 0; i < n - 1; i++) {
      const a = laag * n + i;
      index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  }
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(punten, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

/** Plat vlak binnen een omtrek (x, z), zoals het midden van een dak. */
export function deksel(omtrek: readonly Punt[], y: number, stijl: Verf): Vorm {
  const vorm = new THREE.ShapeGeometry(new THREE.Shape(omtrek.map(([x, z]) => new THREE.Vector2(x, -z))));
  vorm.rotateX(-Math.PI / 2).translate(0, y, 0);
  return verf(vorm, stijl);
}
