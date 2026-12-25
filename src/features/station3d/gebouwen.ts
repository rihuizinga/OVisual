import { TilesRenderer } from '3d-tiles-renderer';
import { GLTFExtensionsPlugin } from '3d-tiles-renderer/plugins';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Coordinaat } from '@/services/ov/types';
import { maakGevel } from './gevel';
import type { Punt } from './spoorpad';
import { ligtIn, STRAAL_M } from './wereld';

const BRON = 'https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/gebouwen/3dtiles';

/** Verdeelt een tegel in gewone gebouwen en gebouwen die over het spoor heen staan. */
function splitsOverSpoor(tegel: THREE.Mesh, matrix: THREE.Matrix4, spoorpunten: readonly Punt[], perrons: readonly Punt[][]): boolean {
  const { geometry } = tegel;
  const [plek, index] = [geometry.getAttribute('position'), geometry.index];
  const nummer = geometry.getAttribute('_feature_id_0') as THREE.BufferAttribute | undefined;
  if (!nummer || !index) return false;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const over = new Set<number>();
  for (let i = 0; i < index.count; i += 3) {
    const id = nummer.getX(index.getX(i));
    if (over.has(id)) continue;
    [a, b, c].forEach((punt, k) => punt.fromBufferAttribute(plek, index.getX(i + k)).applyMatrix4(matrix));
    const [x0, x1, z0, z1] = [Math.min(a.x, b.x, c.x), Math.max(a.x, b.x, c.x), Math.min(a.z, b.z, c.z), Math.max(a.z, b.z, c.z)];
    if (x1 < -STRAAL_M || x0 > STRAAL_M || z1 < -STRAAL_M || z0 > STRAAL_M) continue;
    // Losse blokken op een perron, zoals liftschachten, horen ook bij het station.
    if (perrons.some((perron) => ligtIn([a.x, a.z], perron))) {
      over.add(id);
      continue;
    }
    const kant = (p: THREE.Vector3, q: THREE.Vector3, [x, z]: Punt) => (q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x);
    for (const punt of spoorpunten) {
      if (punt[0] < x0 || punt[0] > x1 || punt[1] < z0 || punt[1] > z1) continue;
      const [k1, k2, k3] = [kant(a, b, punt), kant(b, c, punt), kant(c, a, punt)];
      if ((k1 > 0 && k2 > 0 && k3 > 0) || (k1 < 0 && k2 < 0 && k3 < 0)) {
        over.add(id);
        break;
      }
    }
  }
  if (over.size === 0) return false;
  const [gewoon, boven]: [number[], number[]] = [[], []];
  for (let i = 0; i < index.count; i += 3) {
    const hoeken = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    (over.has(nummer.getX(hoeken[0]!)) ? boven : gewoon).push(...hoeken);
  }
  geometry.setIndex([...gewoon, ...boven]);
  geometry.clearGroups();
  geometry.addGroup(0, gewoon.length, 0);
  geometry.addGroup(gewoon.length, boven.length, 1);
  return true;
}

export interface Gebouwen {
  tegels: TilesRenderer;
  ververs: () => void;
  /** De hal ligt over het spoor: weg bij de trein, dicht vanaf het perron, doorzichtig van boven. */
  toonHal: (vanaf: 'trein' | 'perron' | 'station') => void;
  zetStijl: (alsKaart: boolean, lampen: number) => void;
  opruimen: () => void;
}

/** Echte gebouwvormen van het Kadaster, met het station als middelpunt. */
export function laadGebouwen(
  { lat, lng }: Coordinaat,
  luchtfoto: THREE.Texture,
  spoorpunten: readonly Punt[],
  perrons: readonly Punt[][],
  camera: THREE.PerspectiveCamera,
  renderer: THREE.WebGLRenderer,
  vraagBeeld: () => void,
): Gebouwen {
  const tegels = new TilesRenderer(BRON);
  tegels.registerPlugin(new GLTFExtensionsPlugin({ meshoptDecoder: MeshoptDecoder }));
  tegels.setCamera(camera);
  tegels.errorTarget = 24;
  const stand = { kaart: { value: 0 }, lampen: { value: 0 } };
  const gevels = [maakGevel(luchtfoto, false, stand), maakGevel(luchtfoto, true, stand)];

  const wereldNaarStation = new THREE.Matrix4();
  tegels.ellipsoid.getEastNorthUpFrame((lat * Math.PI) / 180, (lng * Math.PI) / 180, 0, wereldNaarStation);
  const assen = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
  wereldNaarStation.invert().premultiply(assen);
  tegels.group.matrixAutoUpdate = false;
  let maaiveld: number | null = null;
  const plaats = () => {
    tegels.group.matrix.makeTranslation(0, -(maaiveld ?? 46), 0).multiply(wereldNaarStation);
    tegels.group.updateMatrixWorld(true);
  };
  plaats();

  const verwerk = (scene: THREE.Object3D) => {
    scene.updateMatrixWorld(true);
    scene.traverse((deel) => {
      if (!(deel instanceof THREE.Mesh)) return;
      const matrix = new THREE.Matrix4().multiplyMatrices(wereldNaarStation, deel.matrixWorld);
      if (maaiveld === null) maaiveld = zoekMaaiveld(deel, matrix);
      deel.material = splitsOverSpoor(deel, matrix, spoorpunten, perrons) ? gevels : gevels[0]!;
      deel.castShadow = deel.receiveShadow = true;
    });
    plaats();
    vraagBeeld();
  };
  tegels.addEventListener('load-model', ({ scene }) => verwerk(scene as THREE.Object3D));

  return {
    tegels,
    ververs() {
      tegels.setResolutionFromRenderer(camera, renderer);
      tegels.update();
    },
    toonHal(vanaf) {
      const hal = gevels[1]!;
      hal.visible = vanaf !== 'trein';
      hal.opacity = vanaf === 'perron' ? 1 : 0.22;
      hal.transparent = hal.opacity < 1;
      hal.depthWrite = !hal.transparent;
      hal.needsUpdate = true;
    },
    zetStijl(alsKaart, lampen) {
      stand.kaart.value = alsKaart ? 1 : 0;
      stand.lampen.value = lampen;
    },
    opruimen() {
      tegels.dispose();
      gevels.forEach((gevel) => gevel.dispose());
    },
  };
}

/** De meeste gebouwen staan op straatniveau; neem een laag punt uit de buurt. */
function zoekMaaiveld(deel: THREE.Mesh, matrix: THREE.Matrix4): number | null {
  const plek = deel.geometry.getAttribute('position');
  const punt = new THREE.Vector3();
  const hoogtes: number[] = [];
  for (let i = 0; i < plek.count; i += 3) {
    punt.fromBufferAttribute(plek, i).applyMatrix4(matrix);
    if (Math.hypot(punt.x, punt.z) < STRAAL_M) hoogtes.push(punt.y);
  }
  if (hoogtes.length < 50) return null;
  return hoogtes.sort((a, b) => a - b)[Math.floor(hoogtes.length * 0.1)]!;
}
