import * as THREE from 'three';
import { DELEN, DOEK } from './doek';
import { FRONT, KAST, PLANK, TOP } from './maten';

type Blad = readonly [deel: keyof typeof DELEN, van: number, tot: number, onder: number, boven: number, z: number, spiegel?: boolean];
const BLADEN: readonly Blad[] = [
  ['front', 0, FRONT, KAST.onder, TOP, KAST.voor], ['front', -FRONT, 0, KAST.onder, TOP, KAST.voor, true],
  ['naam', -1.05, 1.05, 2.3, 2.62, KAST.voor + 0.08], ['delft', 1.47, 2.13, 0.77, 0.99, KAST.voor + 0.03],
  ['landschap', -0.5, 0.5, 0.79, 1.25, PLANK.voor - 0.07],
  ['rozen', -1.38, -0.52, 0.79, 1.25, PLANK.voor - 0.07], ['rozen', 0.52, 1.38, 0.79, 1.25, PLANK.voor - 0.07],
];

/** De geschilderde bladen, rechtop en met de voorkant naar het plein. */
export function bouwBladen(): THREE.BufferGeometry {
  const [plek, uv, index]: [number[], number[], number[]] = [[], [], []];
  BLADEN.forEach(([deel, van, tot, onder, boven, z, spiegel], i) => {
    const [x, y, breed, hoog] = DELEN[deel];
    const [links, rechts] = [x / DOEK[0], (x + breed) / DOEK[0]];
    const [u0, u1] = spiegel ? [rechts, links] : [links, rechts];
    const [v0, v1] = [1 - (y + hoog) / DOEK[1], 1 - y / DOEK[1]];
    plek.push(van, onder, z, tot, onder, z, tot, boven, z, van, boven, z);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    index.push(...[0, 1, 2, 0, 2, 3].map((nr) => nr + i * 4));
  });
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(BLADEN.flatMap(() => [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vorm.setIndex(index);
  return vorm;
}
