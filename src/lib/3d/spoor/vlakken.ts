import * as THREE from 'three';
import type { Punt } from './spoorpad';

export interface Plek {
  x: number;
  y: number;
  z: number;
  hoek: number;
}

/** Plattegrondvorm met openingen, liggend na een kwartslag. */
export function maakVorm(vlak: readonly Punt[], gaten: Punt[][] = []): THREE.Shape {
  const omtrek = (punten: readonly Punt[]) => punten.map(([x, z]) => new THREE.Vector2(x, -z));
  const vorm = new THREE.Shape(omtrek(vlak));
  vorm.holes.push(...gaten.map((gat) => new THREE.Path(omtrek(gat))));
  return vorm;
}

interface Plaat {
  onder: number;
  dikte: number;
  materiaal: THREE.Material | THREE.Material[];
  gaten?: Punt[][];
}

/** Plat vlak met dikte, zoals een perron of een dak. */
export function plaat(vlak: readonly Punt[], { onder, dikte, materiaal, gaten = [] }: Plaat): THREE.Mesh {
  const geometrie = new THREE.ExtrudeGeometry(maakVorm(vlak, gaten), { depth: dikte, bevelEnabled: false });
  geometrie.rotateX(-Math.PI / 2);
  const deel = new THREE.Mesh(geometrie, materiaal);
  deel.position.y = onder;
  deel.receiveShadow = true;
  return deel;
}

interface Strook {
  van: number;
  tot: number;
}

/** Strook die een lijn volgt, bijvoorbeeld een rail of het ballastbed. */
export function stroken(lijnen: readonly (readonly Punt[])[], delen: Strook[], y: number, materiaal: THREE.Material): THREE.Mesh {
  const [posities, uv, index]: [number[], number[], number[]] = [[], [], []];
  const legStrook = (lijn: readonly Punt[], { van, tot }: Strook) => {
    const eerste = posities.length / 3;
    lijn.forEach((punt, i) => {
      const [vorige, volgende] = [lijn[Math.max(0, i - 1)]!, lijn[Math.min(lijn.length - 1, i + 1)]!];
      const lengte = Math.hypot(volgende[0] - vorige[0], volgende[1] - vorige[1]) || 1;
      const [nx, nz] = [-(volgende[1] - vorige[1]) / lengte, (volgende[0] - vorige[0]) / lengte];
      for (const opzij of [van, tot]) {
        const [x, z] = [punt[0] + nx * opzij, punt[1] + nz * opzij];
        posities.push(x, y, z);
        uv.push(x, z);
      }
      if (i === 0) return;
      const a = eerste + (i - 1) * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    });
  };
  for (const lijn of lijnen) for (const deel of delen) legStrook(lijn, deel);

  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(posities, 3));
  geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometrie.setIndex(index);
  geometrie.computeVertexNormals();
  materiaal.side = THREE.DoubleSide;
  const deel = new THREE.Mesh(geometrie, materiaal);
  deel.receiveShadow = true;
  return deel;
}

/** Veel dezelfde vormen in één keer, zoals dwarsliggers of palen. */
export function herhaal(vorm: THREE.BufferGeometry, materiaal: THREE.Material, plekken: readonly Plek[]): THREE.InstancedMesh {
  const reeks = new THREE.InstancedMesh(vorm, materiaal, plekken.length);
  const matrix = new THREE.Matrix4();
  plekken.forEach(({ x, y, z, hoek }, i) => reeks.setMatrixAt(i, matrix.makeRotationY(hoek).setPosition(x, y, z)));
  reeks.receiveShadow = true;
  return reeks;
}
