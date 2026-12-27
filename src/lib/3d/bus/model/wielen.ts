import * as THREE from 'three';
import { voegSamen, verf, type Verf, type Vorm } from '../../station/basis/vormen';
import { ASSEN, WIEL } from './maten';

const BAND: Verf = { kleur: '#17181a', ruw: 0.9 };
const VELG: Verf = { kleur: '#a9afb4', ruw: 0.4, metaal: 0.6 };
const GAT: Verf = { kleur: '#24272a', ruw: 0.9 };

/** Een wiel met zijn as op nul en de buitenkant naar +x; aan gaten en bouten zie je dat het draait. */
export function bouwWiel(): Vorm {
  const rond = (straal: number, breed: number, x: number, stijl: Verf, zijden = 24) =>
    verf(new THREE.CylinderGeometry(straal, straal, breed, zijden).rotateZ(Math.PI / 2).translate(x, 0, 0), stijl);
  const buiten = WIEL.breed / 2;
  const kring = (aantal: number, straal: number, maak: (y: number, z: number) => Vorm) => Array.from({ length: aantal }, (_, i) => {
    const hoek = (i / aantal) * 2 * Math.PI;
    return maak(Math.cos(hoek) * straal, Math.sin(hoek) * straal);
  });
  return voegSamen([
    rond(WIEL.straal, WIEL.breed, 0, BAND, 28),
    rond(0.31, 0.02, buiten, VELG),
    rond(0.13, 0.07, buiten + 0.02, VELG, 14),
    ...kring(8, 0.225, (y, z) => rond(0.036, 0.006, buiten + 0.012, GAT, 8).translate(0, y, z)),
    ...kring(10, 0.165, (y, z) => rond(0.014, 0.03, buiten + 0.015, GAT, 6).translate(0, y, z)),
  ]);
}

const PLEKKEN = [ASSEN.voor, ASSEN.achter].flatMap((z) => ([-1, 1] as const).map((kant) => ({ z, kant })));

/** Vier wielen die meedraaien; de voorste twee sturen. */
export function maakWielen(vorm: Vorm, lak: THREE.Material) {
  const beeld = new THREE.InstancedMesh(vorm, lak, PLEKKEN.length);
  const [stand, draai, een, plek] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3()];
  const hoeken = new THREE.Euler(0, 0, 0, 'YXZ');
  /** `meters` is hoe ver de bus gereden heeft, `stuur` hoe ver de voorwielen naar rechts staan. */
  function zet(meters: number, stuur: number) {
    PLEKKEN.forEach(({ z, kant }, i) => {
      const om = kant === 1 ? 0 : Math.PI;
      hoeken.set((-kant * meters) / WIEL.straal, om - (z === ASSEN.voor ? stuur : 0), 0);
      beeld.setMatrixAt(i, stand.compose(plek.set(kant * WIEL.opzij, WIEL.straal, z), draai.setFromEuler(hoeken), een));
    });
    beeld.instanceMatrix.needsUpdate = true;
  }
  zet(0, 0);
  beeld.frustumCulled = false;
  return { beeld, zet, opruimen: () => beeld.dispose() };
}
