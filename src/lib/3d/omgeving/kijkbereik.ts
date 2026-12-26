import type { TilesRenderer } from '3d-tiles-renderer';
import * as THREE from 'three';
import { klem } from '@/lib/rekenen/getal';

/** Zo ver halen we gebouwen op: op straat staat de rest achter een gevel, uit de lucht zie je meer. */
const [VER_STRAAT_M, VER_LUCHT_M] = [900, 1500];
/** Vanaf deze hoogte kijk je helemaal over de daken heen. */
const BOVEN_DAKEN_M = 80;
/** Wat je niet meer ziet, mag tot hier blijven; is het voller, dan komt er niets bij. Een telefoon sluit de pagina als die te vol raakt. */
const [BEWAAR_BYTES, HOOGSTENS_BYTES] = [50e6, 150e6];

export function beperkGeheugen({ lruCache }: TilesRenderer) {
  lruCache.minBytesSize = BEWAAR_BYTES;
  lruCache.maxBytesSize = HOOGSTENS_BYTES;
  // De bron telt in stukken stad; het aantal zegt niets over de grootte.
  lruCache.minSize = 0;
}

/** Een camera die alleen kiest welke gebouwen we ophalen. Hij kijkt mee met de echte, maar minder ver. */
export function maakKiescamera(echt: THREE.PerspectiveCamera) {
  const camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = false;
  return {
    camera,
    volg() {
      echt.updateMatrixWorld();
      camera.copy(echt, false);
      camera.matrixAutoUpdate = false;
      camera.matrix.copy(echt.matrixWorld);
      camera.matrixWorld.copy(echt.matrixWorld);
      camera.matrixWorldInverse.copy(echt.matrixWorldInverse);
      const hoog = klem(echt.matrixWorld.elements[13]! / BOVEN_DAKEN_M);
      camera.far = Math.min(echt.far, VER_STRAAT_M + (VER_LUCHT_M - VER_STRAAT_M) * hoog);
      camera.updateProjectionMatrix();
    },
  };
}
