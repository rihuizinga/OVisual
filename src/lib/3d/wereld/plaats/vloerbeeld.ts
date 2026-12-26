import * as THREE from 'three';
import type { Vloer } from '../typen';

const DIKTE_M = 0.25;
/** Een haartje boven de luchtfoto, zodat ze niet door elkaar flikkeren. */
const BOVEN_M = 0.02;

/** Tekent beloopbare vlakken als dunne platen, zodat je altijd ziet waar je kunt lopen. */
export function tekenVloeren(vloeren: readonly Vloer[], materiaal: THREE.Material): THREE.Mesh {
  const [plekken, uv, index]: [number[], number[], number[]] = [[], [], []];
  const punt = (x: number, y: number, z: number) => {
    plekken.push(x, y, z);
    uv.push(x, z);
    return plekken.length / 3 - 1;
  };
  for (const { vlak, hoogte } of vloeren) {
    const boven = vlak.map(([x, z]) => punt(x, hoogte(x, z) - BOVEN_M, z));
    const driehoeken = THREE.ShapeUtils.triangulateShape(vlak.map(([x, z]) => new THREE.Vector2(x, -z)), []);
    for (const [a, b, c] of driehoeken as [number, number, number][]) index.push(boven[a]!, boven[b]!, boven[c]!);
    vlak.forEach(([x, z], i) => {
      const [nx, nz] = vlak[(i + 1) % vlak.length]!;
      const [y, ny] = [hoogte(x, z) - BOVEN_M, hoogte(nx, nz) - BOVEN_M];
      const hoeken = [punt(x, y, z), punt(nx, ny, nz), punt(nx, ny - DIKTE_M, nz), punt(x, y - DIKTE_M, z)] as const;
      index.push(hoeken[0], hoeken[1], hoeken[2], hoeken[0], hoeken[2], hoeken[3]);
    });
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  const deel = new THREE.Mesh(vorm, materiaal);
  deel.receiveShadow = true;
  return deel;
}
