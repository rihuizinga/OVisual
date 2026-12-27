import * as THREE from 'three';
import { magBewegen } from '@/lib/beweging';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { begrens } from '@/lib/3d/wereld/zoom';

/** Waar de camera staat, en waar hij naar kijkt. */
export interface Vaststand {
  plek: Plaats;
  naar: Plaats;
  /** Hoe wijd het beeld is, in graden; anders zoals altijd. */
  wijd?: number;
}

const WISSEL_S = 0.8;

/** Zet de camera op een vaste plek zolang je iets doet waar je bij zit, zoals pianospelen, en glijdt daarna terug. */
export function maakVastbeeld(camera: THREE.PerspectiveCamera) {
  const [plek, draai, matrix] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Matrix4()];
  let [stand, deel, wijd]: [Vaststand | null, number, number | undefined] = [null, 0, undefined];
  const zacht = () => deel * deel * (3 - 2 * deel);
  return {
    /** Ook tijdens het heen en weer glijden: dan kijk je nooit door eigen ogen. */
    actief: () => stand !== null || deel > 0,
    zet(nieuw: Vaststand | null) {
      if (nieuw === stand) return;
      stand = nieuw;
      if (!nieuw) return;
      wijd = nieuw.wijd;
      plek.set(nieuw.plek.x, nieuw.plek.y, nieuw.plek.z);
      draai.setFromRotationMatrix(matrix.lookAt(plek, new THREE.Vector3(nieuw.naar.x, nieuw.naar.y, nieuw.naar.z), camera.up));
    },
    /** Hoe wijd het beeld nu is, als het anders `gewoon` was. */
    wijdte: (gewoon: number) => gewoon + ((wijd ?? gewoon) - gewoon) * zacht(),
    /** Na de gewone camera: schuift het beeld daarvandaan naar de vaste plek. */
    ververs(sec: number) {
      deel = magBewegen() ? begrens(deel + (stand ? sec : -sec) / WISSEL_S, 0, 1) : Number(stand !== null);
      if (deel === 0) return;
      camera.position.lerp(plek, zacht());
      camera.quaternion.slerp(draai, zacht());
    },
  };
}
