import { isZuinig } from '../../licht/zuinig';
import type { TilesRenderer } from '3d-tiles-renderer';
import * as THREE from 'three';
import { klem } from '@/lib/rekenen/getal';

/** Zo ver halen we gebouwen op: op straat staat de rest achter een gevel, uit de lucht zie je meer. */
const [VER_STRAAT_M, VER_LUCHT_M] = [900, 1500];
/** Vanaf deze hoogte kijk je helemaal over de daken heen. */
const BOVEN_DAKEN_M = 80;
/**
 * Wat je niet meer ziet, mag tot 50 MB blijven. Past er boven de 180 MB niets meer bij, dan toont de bibliotheek ook het grove niveau niet
 * en zijn alle gebouwen weg; laat dus ruimte. Rond Delft is 135 MB nodig. Het telt één keer, want wat getekend is, laten we hier los.
 */
const [BEWAAR_BYTES, HOOGSTENS_BYTES] = [50e6, 180e6];

export function beperkGeheugen({ lruCache }: TilesRenderer) {
  lruCache.minBytesSize = isZuinig() ? 22e6 : BEWAAR_BYTES;
  lruCache.maxBytesSize = HOOGSTENS_BYTES;
  // De bron telt in stukken stad; het aantal zegt niets over de grootte.
  lruCache.minSize = 0;
}

/**
 * Bepaalt wiens blik telt bij het ophalen: gewoon die van de kiescamera, of een tijdje die van andere ogen, om een plek klaar te
 * zetten waar je nog niet bent. Ook die ogen kijken niet verder dan je op straat kunt zien, anders loopt het geheugen vol.
 */
export function maakBlik(tegels: Pick<TilesRenderer, 'setCamera' | 'deleteCamera' | 'setResolutionFromRenderer'>,
  echt: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer) {
  const kies = maakKiescamera(echt);
  let ogen: readonly THREE.PerspectiveCamera[] = [kies.camera];
  tegels.setCamera(kies.camera);
  return {
    kijkRond(andere: readonly THREE.PerspectiveCamera[] | null) {
      ogen.forEach((oog) => tegels.deleteCamera(oog));
      ogen = andere?.length ? andere : [kies.camera];
      for (const oog of andere ?? []) {
        oog.far = Math.min(oog.far, isZuinig() ? 600 : VER_STRAAT_M);
        oog.updateProjectionMatrix();
        oog.updateMatrixWorld();
      }
      ogen.forEach((oog) => tegels.setCamera(oog));
    },
    /** Voor elk beeld. */
    volg() {
      kies.volg();
      ogen.forEach((oog) => tegels.setResolutionFromRenderer(oog, renderer));
    },
  };
}

/** Een camera die alleen kiest welke gebouwen we ophalen. Hij kijkt mee met de echte, maar minder ver. */
export function maakKiescamera(echt: THREE.PerspectiveCamera) {
  const mobiel = isZuinig();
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
      const bereik = mobiel ? Math.max(600 + 450 * hoog, echt.matrixWorld.elements[13]! * 1.35 + 250)
        : VER_STRAAT_M + (VER_LUCHT_M - VER_STRAAT_M) * hoog;
      camera.far = Math.min(echt.far, VER_LUCHT_M, bereik);
      camera.updateProjectionMatrix();
    },
  };
}
