import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';

/** Van het hart van het spoor tot het midden van een rail, en hoe breed de rail in de straat is: normaalspoor met groefrails. */
const [RAIL_M, BREED_M] = [0.75, 0.09];
/** Net boven het wegdek, dat hier acht centimeter onder de stoep ligt. */
const RAILS_Y = -0.072;

/** Beide rails van elk spoor, als platte stroken in de straat. */
export function railvorm(sporen: readonly (readonly Punt[])[]): THREE.BufferGeometry {
  const [plekken, index]: [number[], number[]] = [[], []];
  for (const spoor of sporen) {
    for (const kant of [-RAIL_M, RAIL_M]) {
      spoor.forEach(([x, z], i) => {
        const [[ax, az], [bx, bz]] = [spoor[Math.max(0, i - 1)]!, spoor[Math.min(spoor.length - 1, i + 1)]!];
        const lengte = Math.hypot(bx - ax, bz - az) || 1;
        const [dx, dz] = [(bx - ax) / lengte, (bz - az) / lengte];
        const n = plekken.length / 3;
        for (const opzij of [kant - BREED_M / 2, kant + BREED_M / 2]) plekken.push(x - dz * opzij, RAILS_Y, z + dx * opzij);
        if (i > 0) index.push(n - 2, n - 1, n, n - 1, n + 1, n);
      });
    }
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(plekken.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  vorm.setIndex(index);
  return vorm;
}

/** De tramrails in de Westvest en de Phoenixstraat, in één tekenopdracht. */
export function maakRails(sporen: readonly (readonly Punt[])[]) {
  const beeld = new THREE.Mesh(railvorm(sporen), new THREE.MeshStandardMaterial({
    color: '#8d9094', roughness: 0.38, metalness: 0.65,
    // Ver weg vallen straat en rail anders op dezelfde diepte, en dan flikkert het.
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  }));
  beeld.receiveShadow = true;
  return {
    beeld,
    opruimen() {
      beeld.geometry.dispose();
      beeld.material.dispose();
    },
  };
}
