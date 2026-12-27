import * as THREE from 'three';
import { BLOKSTRAAL_M } from './blokken';
import type { Dakraster } from './dakraster';
import { maakHorizon } from './horizon';
import { grensVan } from './schuil';

/** De randen van daken zijn ruim genomen; tot zover verplaatsen verandert niets aan wat schuilgaat. */
const VERPLAATST_M = 1;

const [oog, plek] = [new THREE.Vector3(), new THREE.Vector3()];
const terug = new THREE.Matrix4();
const doos = new THREE.Box3();

/** Weet welke vakken helemaal achter andere huizen schuilgaan. De daken staan bij de tegel, de blokken bij het vak. */
export function maakVerberger(groep: THREE.Object3D) {
  const horizon = maakHorizon();
  const vorige = new THREE.Vector3(Infinity, 0, 0);
  const berekend = new THREE.Vector3(Infinity, 0, 0);
  let welke = '';
  let bruikbaar = false;

  function bereken(ik: THREE.Vector3, tegels: readonly THREE.Object3D[]) {
    horizon.begin(ik.y);
    for (const tegel of tegels) {
      oog.copy(ik).applyMatrix4(terug.copy(tegel.matrixWorld).invert());
      horizon.voegToe(tegel.userData.daken as Dakraster, oog);
    }
    horizon.klaar();
    berekend.copy(ik);
  }
  return {
    /** Voor elk beeld, voordat je naar vakken vraagt. */
    kijk(ik: THREE.Vector3) {
      // In een rijdende trein verandert alles elk beeld; dan is uitrekenen duurder dan tekenen.
      bruikbaar = ik.distanceTo(vorige) < VERPLAATST_M && ik.y > 0;
      vorige.copy(ik);
      if (!bruikbaar) return;
      const tegels: THREE.Object3D[] = [];
      groep.traverseVisible((deel) => deel.userData.daken && tegels.push(deel));
      const nu = tegels.map(({ id }) => id).join();
      if (nu === welke && ik.distanceTo(berekend) < VERPLAATST_M) return;
      welke = nu;
      bereken(ik, tegels);
    },
    /** Voor een los nagebouwd ding, als één rond blok. */
    gaatDingSchuil(ding: THREE.Mesh): boolean {
      const grens = bruikbaar && grensVan(ding);
      if (!grens) return false;
      const { min, max } = doos.copy(grens).applyMatrix4(ding.matrixWorld);
      const straal = Math.hypot(max.x - min.x, max.z - min.z) / 2;
      return horizon.verbergt((min.x + max.x) / 2 - berekend.x, (min.z + max.z) / 2 - berekend.z, straal, max.y);
    },
    gaatSchuil(vak: THREE.Object3D): boolean {
      const blokken = vak.userData.blokken as Float32Array | undefined;
      if (!bruikbaar || !blokken) return false;
      for (let i = 0; i < blokken.length; i += 3) {
        plek.set(blokken[i]!, blokken[i + 2]!, blokken[i + 1]!).applyMatrix4(vak.matrixWorld).sub(berekend);
        if (!horizon.verbergt(plek.x, plek.z, BLOKSTRAAL_M, plek.y + berekend.y)) return false;
      }
      return true;
    },
  };
}
