import * as THREE from 'three';
import { vloermateriaal, type Verte } from '../../materiaal';
import type { Brugrand } from './kaart/brugranden';
import { PEILHOOGTE } from './typen';

/** Dikte van het dek boven het hoogste punt van de boog, en breedte van de stenen voet aan elke oever. */
const [DEK_M, VOET_M, STUKJES] = [0.38, 0.35, 14];
const [LEUNING_M, STIJL_M, NAAR_BINNEN_M] = [1, 1.6, 0.12];

/** Onderkant van de zijkant, `s` meter vanaf de oever: een platte boog, zoals onder de oude grachtenbruggen. */
export function boogOnder(s: number, lengte: number): number {
  const open = lengte - 2 * VOET_M;
  const deel = ((s - VOET_M) / open) * 2 - 1;
  if (Math.abs(deel) >= 1) return PEILHOOGTE.water - 0.02;
  return PEILHOOGTE.water + (-DEK_M - PEILHOOGTE.water) * Math.sqrt(1 - deel * deel);
}

function zijkanten(randen: readonly Brugrand[]): THREE.BufferGeometry {
  const [plekken, normalen, uv]: [number[], number[], number[]] = [[], [], []];
  for (const { a, b } of randen) {
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const grens = [0, VOET_M, ...Array.from({ length: STUKJES - 1 }, (_, i) =>
      VOET_M + ((lengte - 2 * VOET_M) * (1 - Math.cos(((i + 1) * Math.PI) / STUKJES))) / 2), lengte - VOET_M, lengte];
    for (let i = 1; i < grens.length; i++) {
      const [s, t] = [grens[i - 1]!, grens[i]!];
      const hoeken = [[s, 0.012], [t, 0.012], [t, boogOnder(t, lengte)], [s, boogOnder(s, lengte)]] as const;
      for (const k of [0, 2, 1, 0, 3, 2]) {
        const [langs, y] = hoeken[k]!;
        plekken.push(a[0] + rx * langs, y, a[1] + rz * langs);
        normalen.push(-rz, 0, rx);
        uv.push(langs, y);
      }
    }
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}

/** Een leuning is een rij staven: elk een blokje dat op maat is getrokken. */
function staven(randen: readonly Brugrand[]): THREE.Matrix4[] {
  return randen.flatMap(({ a, b }) => {
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const draai = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(rz, rx));
    const staaf = (s: number, y: number, maat: readonly [number, number, number]) => new THREE.Matrix4().compose(
      new THREE.Vector3(a[0] + rx * s + rz * NAAR_BINNEN_M, y, a[1] + rz * s - rx * NAAR_BINNEN_M), draai, new THREE.Vector3(...maat),
    );
    const aantal = Math.max(1, Math.round(lengte / STIJL_M));
    return [
      staaf(lengte / 2, LEUNING_M, [lengte, 0.05, 0.07]),
      ...[0.35, 0.68].map((y) => staaf(lengte / 2, y, [lengte, 0.03, 0.03])),
      ...Array.from({ length: aantal + 1 }, (_, i) => staaf((i / aantal) * lengte, LEUNING_M / 2, [0.05, LEUNING_M, 0.05])),
    ];
  });
}

/** Gemetselde bogen en ijzeren leuningen van alle bruggen in dit stuk stad, in twee tekenopdrachten. */
export function maakBruggen(randen: readonly Brugrand[], verte: Verte) {
  const groep = new THREE.Group();
  if (!randen.length) return { groep, opruimen() {} };
  const steen = vloermateriaal('klinkerHalfsteens', { buiten: true, verte, plek: 'uv' });
  const ijzer = new THREE.MeshStandardMaterial({ color: '#1b211f', roughness: 0.5, metalness: 0.3 });
  const muur = new THREE.Mesh(zijkanten(randen), steen);
  const standen = staven(randen);
  const leuning = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ijzer, standen.length);
  standen.forEach((stand, i) => leuning.setMatrixAt(i, stand));
  muur.receiveShadow = leuning.receiveShadow = leuning.castShadow = true;
  groep.add(muur, leuning);
  return {
    groep,
    opruimen() {
      muur.geometry.dispose();
      leuning.geometry.dispose();
      leuning.dispose();
      steen.dispose();
      ijzer.dispose();
    },
  };
}
