import * as THREE from 'three';
import { magBewegen } from '@/lib/beweging';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { begrens } from '@/lib/3d/wereld/zoom';

/** Waar de camera staat, en waar hij naar kijkt. */
export interface Vaststand {
  plek: Plaats;
  naar: Plaats;
}

const WISSEL_S = 0.8;

/**
 * Zet de camera op een vaste plek zolang je iets doet waar je bij zit, zoals pianospelen, en glijdt daarna terug.
 * Een andere vaste plek, zoals naar je publiek, schuift ook rustig in beeld.
 */
export function maakVastbeeld(camera: THREE.PerspectiveCamera) {
  const [plek, draai, matrix] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Matrix4()];
  /** Waar het beeld vandaan schuift als er van plek gewisseld is, en hoe ver dat is. */
  const [vanPlek, vanDraai] = [new THREE.Vector3(), new THREE.Quaternion()];
  const [doel, doeldraai] = [new THREE.Vector3(), new THREE.Quaternion()];
  let [stand, deel, over]: [Vaststand | null, number, number] = [null, 0, 1];
  const glij = (hoe: number) => hoe * hoe * (3 - 2 * hoe);
  return {
    /** Ook tijdens het heen en weer glijden: dan kijk je nooit door eigen ogen. */
    actief: () => stand !== null || deel > 0,
    zet(nieuw: Vaststand | null) {
      if (nieuw === stand) return;
      if (nieuw && stand) {
        vanPlek.lerp(plek, glij(over));
        vanDraai.slerp(draai, glij(over));
        over = 0;
      }
      stand = nieuw;
      if (!nieuw) return;
      plek.set(nieuw.plek.x, nieuw.plek.y, nieuw.plek.z);
      draai.setFromRotationMatrix(matrix.lookAt(plek, new THREE.Vector3(nieuw.naar.x, nieuw.naar.y, nieuw.naar.z), camera.up));
    },
    /** Na de gewone camera: schuift het beeld daarvandaan naar de vaste plek. */
    ververs(sec: number) {
      deel = magBewegen() ? begrens(deel + (stand ? sec : -sec) / WISSEL_S, 0, 1) : Number(stand !== null);
      if (deel === 0) return;
      over = magBewegen() ? Math.min(1, over + sec / WISSEL_S) : 1;
      if (over === 1) {
        vanPlek.copy(plek);
        vanDraai.copy(draai);
      }
      camera.position.lerp(doel.copy(vanPlek).lerp(plek, glij(over)), glij(deel));
      camera.quaternion.slerp(doeldraai.copy(vanDraai).slerp(draai, glij(over)), glij(deel));
    },
  };
}
