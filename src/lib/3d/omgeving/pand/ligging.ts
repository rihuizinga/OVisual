import * as THREE from 'three';
import type { Voet } from './hoogte';

/** Hoogte van de straat boven de ellipsoïde zolang we die niet gemeten hebben; past bij het westen van Nederland. */
const GEWOON_MAAIVELD_M = 46;
/** Een kleiner verschil is de moeite niet: de hoogte telt alleen voor welke tegels er geladen worden. */
const VERSCHIL_M = 1;
/** De hoogte van de straat komt van de dichtstbijzijnde tegels, dus één tegel met een fout wint nooit. */
const [TEGELS, VER_M] = [5, 2000];
/** Lager of hoger ligt geen straat in Nederland, gerekend vanaf de ellipsoïde. */
const [LAAGST_M, HOOGST_M] = [30, 380];

/** Waar een tegel ligt. Zijn vorm staat in meters rond het station van toen, met de straat op nul. */
export interface Tegelplek {
  naarStation: THREE.Matrix4;
  ouder: THREE.Matrix4;
  midden: Voet;
}

const omhoog = (hoogte: number) => new THREE.Matrix4().makeTranslation(0, hoogte, 0);

/**
 * Zet tegels neer met de straat op nul. De groep zakt evenveel als de tegels erin stijgen, dus op welke hoogte we ook
 * uitkomen: gebouwen staan altijd op straat.
 */
export function maakLigging(groep: THREE.Group) {
  const tegels = new Map<THREE.Object3D, Tegelplek>();
  let naarMidden = new THREE.Matrix4();
  let maaiveld = GEWOON_MAAIVELD_M;

  const zetNeer = (deel: THREE.Object3D, { naarStation, ouder }: Tegelplek) => {
    deel.matrixAutoUpdate = false;
    deel.matrix.multiplyMatrices(naarStation, ouder).invert().multiply(omhoog(maaiveld));
    // Zelf doorgeven: de tegelgroep doet dat alleen als hij verschuift, en slaat tegels over die nu niet in beeld zijn.
    deel.updateMatrixWorld(true);
  };
  function meet(): number {
    const punt = new THREE.Vector3();
    const hoogten = [...tegels.values()].flatMap(({ naarStation, midden }) => {
      punt.set(midden.x, midden.y, midden.z).applyMatrix4(naarStation.clone().invert()).applyMatrix4(naarMidden);
      const ver = Math.hypot(punt.x, punt.z);
      return ver > VER_M || !(punt.y > LAAGST_M && punt.y < HOOGST_M) ? [] : [{ ver, y: punt.y }];
    }).sort((a, b) => a.ver - b.ver).slice(0, TEGELS).map(({ y }) => y).sort((a, b) => a - b);
    return hoogten[Math.floor((hoogten.length - 1) / 2)] ?? maaiveld;
  }
  function plaats() {
    const nieuw = meet();
    if (Math.abs(nieuw - maaiveld) > VERSCHIL_M) maaiveld = nieuw;
    groep.matrixAutoUpdate = false;
    groep.matrix.copy(omhoog(-maaiveld)).multiply(naarMidden);
    groep.updateMatrixWorld(true);
    tegels.forEach((plek, deel) => zetNeer(deel, plek));
  }
  return {
    wereldNaarStation: () => naarMidden,
    maaiveld: () => maaiveld,
    plaats,
    /** Een tegel kreeg een vorm. */
    zet(deel: THREE.Object3D, plek: Tegelplek) {
      tegels.set(deel, plek);
      zetNeer(deel, plek);
    },
    vergeet: (scene: THREE.Object3D) => scene.traverse((deel) => tegels.delete(deel)),
    verplaats(nieuw: THREE.Matrix4) {
      naarMidden = nieuw;
      plaats();
    },
  };
}
export type Ligging = ReturnType<typeof maakLigging>;
