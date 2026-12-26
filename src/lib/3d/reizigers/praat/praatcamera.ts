import * as THREE from 'three';
import { vloeiend } from '@/lib/rekenen/getal';
import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';
import { kruin } from './wie';

const DUUR_S = 0.6;
/** Vlak achter en naast je schouder, op ooghoogte. */
const [ACHTER_M, NAAST_M, HOOG_M] = [0.75, 0.62, 1.66];
/** Zoveel onder het gezicht richten we, zodat het boven het tekstvak te zien is. */
const LAGER_M = 0.52;
const RUIM_M = 0.08;

const OMHOOG = new THREE.Vector3(0, 1, 0);

/** Kijkt tijdens een gesprek over je schouder mee, zodat je het gezicht van de ander ziet. */
export function maakPraatcamera(camera: THREE.Camera, navigatie: RustigeNavigatie, rustig: boolean) {
  const [plek, naar, matrix, draai] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4(), new THREE.Quaternion()];
  let [deel, kant] = [0, 0];

  /** Waar de camera komt aan de linker- (-1) of rechterkant (1), of null als daar een muur is. */
  function naast(ik: Plaats, ander: Plaats, welke: number): Plaats | null {
    const lang = Math.hypot(ander.x - ik.x, ander.z - ik.z) || 1;
    const [vx, vz] = [(ander.x - ik.x) / lang, (ander.z - ik.z) / lang];
    const [dx, dz] = [-vx * ACHTER_M - vz * welke * NAAST_M, -vz * ACHTER_M + vx * welke * NAAST_M];
    const kan = navigatie.stap(ik, dx, dz, 0.1);
    return Math.hypot(kan.x - ik.x - dx, kan.z - ik.z - dz) < RUIM_M ? kan : null;
  }

  return {
    /** Na de gewone camera, elk beeld. `wie` is met wie je praat. */
    ververs(sec: number, ik: Plaats, wie: Reiziger | null) {
      if (wie && kant === 0) kant = naast(ik, wie.houding, 1) ? 1 : naast(ik, wie.houding, -1) ? -1 : 0;
      const stand = wie && kant !== 0 ? naast(ik, wie.houding, kant) : null;
      const erbij = stand ? 1 : -1;
      deel = rustig ? Math.max(0, erbij) : Math.min(1, Math.max(0, deel + (erbij * sec) / DUUR_S));
      if (deel === 0) return void (wie || (kant = 0));
      if (stand && wie) {
        const { x, y, z } = kruin(wie);
        plek.set(stand.x, ik.y + HOOG_M, stand.z);
        draai.setFromRotationMatrix(matrix.lookAt(plek, naar.set(x, y - LAGER_M, z), OMHOOG));
      }
      camera.position.lerp(plek, vloeiend(deel));
      camera.quaternion.slerp(draai, vloeiend(deel));
    },
  };
}
