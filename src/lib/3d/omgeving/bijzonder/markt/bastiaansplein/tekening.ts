import * as THREE from 'three';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { KIJKPLEK } from './maten';
import { naarGrond, VEL } from './perspectief';
import { maakSchildering } from './schildering';

const [DICHTBIJ_M, WEG_M] = [70, 95];
/** Net boven de stenen, en nooit zo hoog dat je het als plaat ziet. */
const BOVEN_M = 0.02;
const [KOLOMMEN, RIJEN] = [8, 48];

/** Het vel zoals je het vanaf de kijkplek ziet, uitgerekt over de grond. Per rijtje klopt het perspectief bijna precies. */
export function bouwVel(): THREE.BufferGeometry {
  const vorm = new THREE.PlaneGeometry(1, 1, KOLOMMEN, RIJEN);
  const [plek, uv, normaal] = [vorm.getAttribute('position'), vorm.getAttribute('uv'), vorm.getAttribute('normal')];
  for (let i = 0; i < plek.count; i++) {
    // Ver weg is een streep op het vel een heel eind op straat: neem daar de rijen dichter op elkaar.
    const v = uv.getY(i) ** 0.6;
    const [x, z] = naarGrond(VEL.links + uv.getX(i) * VEL.breed, VEL.boven + (1 - v) * VEL.hoog);
    uv.setY(i, v);
    plek.setXYZ(i, x, BOVEN_M, z);
    normaal.setXYZ(i, 0, 1, 0);
  }
  vorm.computeBoundingSphere();
  return vorm;
}

/** De straattekening op het Bastiaansplein. Vanaf de kijkplek is het een diepe put; van opzij een uitgerekte vlek verf. */
export function maakStraattekening(): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(KIJKPLEK);
  let vel: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null;
  function ruimOp() {
    vel?.removeFromParent();
    vel?.geometry.dispose();
    vel?.material.map?.dispose();
    vel?.material.dispose();
    vel = null;
  }
  return {
    groep, zet,
    ververs(camera) {
      const afstand = ver(camera);
      if (afstand > WEG_M) ruimOp();
      if (vel || afstand > DICHTBIJ_M) return false;
      const stof = new THREE.MeshStandardMaterial({
        map: maakSchildering(), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2,
      });
      vel = voegToe(new THREE.Mesh(bouwVel(), stof));
      vel.castShadow = false;
      return false;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}
