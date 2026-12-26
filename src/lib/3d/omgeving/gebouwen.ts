import { TilesRenderer } from '3d-tiles-renderer';
import { GLTFExtensionsPlugin } from '3d-tiles-renderer/plugins';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Coordinaat } from '@/services/ov/types';
import type { Toneel } from './toneel';
import { maakGevel } from './gevel';
import type { Punt } from '../spoor/spoorpad';
import { splitsOverSpoor, zoekMaaiveld } from './gebouwtegel';

const BRON = 'https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/gebouwen/3dtiles';

export interface Gebouwen {
  tegels: TilesRenderer;
  ververs: () => void;
  /** De hal ligt over het spoor: weg bij de trein, dicht vanaf het perron, doorzichtig van boven. */
  toonHal: (vanaf: 'trein' | 'perron' | 'station') => void;
  zetStijl: (alsKaart: boolean, lampen: number) => void;
  opruimen: () => void;
}

interface Opzet {
  midden: Coordinaat;
  luchtfoto: THREE.Texture;
  spoorpunten: readonly Punt[];
  perrons: readonly Punt[][];
  toneel: Pick<Toneel, 'camera' | 'renderer' | 'vraagBeeld'>;
}

/** Van wereldcoördinaten naar meters rond het midden: x oost, y omhoog, z zuid. */
function naarStation(tegels: TilesRenderer, { lat, lng }: Coordinaat): THREE.Matrix4 {
  const matrix = new THREE.Matrix4();
  tegels.ellipsoid.getEastNorthUpFrame(THREE.MathUtils.degToRad(lat), THREE.MathUtils.degToRad(lng), 0, matrix);
  const assen = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
  return matrix.invert().premultiply(assen);
}

/** Echte gebouwvormen van het Kadaster, met het station als middelpunt. */
export function laadGebouwen({ midden, luchtfoto, spoorpunten, perrons, toneel }: Opzet): Gebouwen {
  const { camera, renderer, vraagBeeld } = toneel;
  const tegels = new TilesRenderer(BRON);
  tegels.registerPlugin(new GLTFExtensionsPlugin({ meshoptDecoder: MeshoptDecoder }));
  tegels.setCamera(camera);
  tegels.errorTarget = 24;
  const stand = { kaart: { value: 0 }, lampen: { value: 0 } };
  const gevels = [maakGevel(luchtfoto, false, stand), maakGevel(luchtfoto, true, stand)];

  const wereldNaarStation = naarStation(tegels, midden);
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
  // Tegels komen druppelsgewijs binnen; blijf kijken tot alles er is.
  tegels.addEventListener('needs-update', vraagBeeld);
  tegels.addEventListener('needs-render', vraagBeeld);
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
