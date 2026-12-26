import { TilesRenderer } from '3d-tiles-renderer';
import { GLTFExtensionsPlugin } from '3d-tiles-renderer/plugins';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Coordinaat } from '@/services/ov/types';
import type { Toneel } from './toneel';
import type { Punt } from '../spoor/spoorpad';
import { STRAAL_M } from '../spoor/wereld';
import { TORENS } from './bijzonder';
import { maakTorengroep, TORENNAAM } from './bijzonder/torengroep';
import { maakAankleder } from './pand/aankleden';
import { maakPandmateriaal } from './pand/materiaal';
import { splitsOverSpoor, zoekMaaiveld } from './gebouwtegel';

const BRON = 'https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/gebouwen/3dtiles';

export interface Gebouwen {
  tegels: TilesRenderer;
  ververs: () => void;
  /** De hal ligt over het spoor en staat bij je trein of je route in de weg. */
  toonHal: (aan: boolean) => void;
  zetLampen: (sterkte: number) => void;
  /** Schuift alles op naar een nieuw middelpunt, voor een camera die meereist. */
  verplaats: (midden: Coordinaat, luchtfoto: THREE.Texture) => void;
  opruimen: () => void;
}

interface Opzet {
  midden: Coordinaat;
  luchtfoto: THREE.Texture;
  /** Breedte van de luchtfoto in meters. */
  fotomaat?: number;
  /** Zo ver rond de camera staan geen gebouwen in de weg, in meters. */
  vrij?: number;
  spoorpunten: () => readonly Punt[];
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

/** Plek van een geladen deel in wereldcoördinaten, los van waar de groep nu staat. */
function naarBol(groep: THREE.Object3D, deel: THREE.Object3D): THREE.Matrix4 {
  return groep.matrixWorld.clone().invert().multiply(deel.matrixWorld);
}

function maaiveldVan(groep: THREE.Object3D, wereldNaarStation: THREE.Matrix4): number | null {
  let hoogte: number | null = null;
  groep.traverse((deel) => {
    if (hoogte !== null || deel.name === TORENNAAM || !(deel instanceof THREE.Mesh)) return;
    hoogte = zoekMaaiveld(deel, new THREE.Matrix4().multiplyMatrices(wereldNaarStation, naarBol(groep, deel)));
  });
  return hoogte;
}

function maakTegels(camera: THREE.Camera): TilesRenderer {
  const tegels = new TilesRenderer(BRON);
  tegels.registerPlugin(new GLTFExtensionsPlugin({ meshoptDecoder: MeshoptDecoder }));
  tegels.setCamera(camera);
  tegels.errorTarget = 24;
  return tegels;
}

/** Tegels komen druppelsgewijs binnen; blijf kijken tot alles er is. */
function luisterNaarTegels(tegels: TilesRenderer, vraagBeeld: () => void, verwerk: (scene: THREE.Object3D) => void) {
  tegels.addEventListener('needs-update', vraagBeeld);
  tegels.addEventListener('needs-render', vraagBeeld);
  tegels.addEventListener('load-model', ({ scene }) => verwerk(scene as THREE.Object3D));
}

/** Echte gebouwvormen van het Kadaster, met het station als middelpunt. */
export function laadGebouwen({ midden, luchtfoto, fotomaat = STRAAL_M * 2, vrij = 0, spoorpunten, perrons, toneel }: Opzet): Gebouwen {
  const { camera, renderer, vraagBeeld } = toneel;
  const tegels = maakTegels(camera);
  const stand = { lampen: { value: 0 }, vrij: { value: vrij } };
  const gevels = [maakPandmateriaal(false, stand), maakPandmateriaal(true, stand)];
  const aankleder = maakAankleder(() => wereldNaarStation);
  aankleder.zetPlek(midden, luchtfoto, fotomaat);

  let wereldNaarStation = naarStation(tegels, midden);
  tegels.group.matrixAutoUpdate = false;
  let maaiveld: number | null = null;
  const torens = maakTorengroep(tegels.group, TORENS, gevels[0]!);
  torens.verplaats(midden);
  const plaats = () => {
    torens.plaats(wereldNaarStation, maaiveld ?? 46);
    tegels.group.matrix.makeTranslation(0, -(maaiveld ?? 46), 0).multiply(wereldNaarStation);
    tegels.group.updateMatrixWorld(true);
  };
  plaats();

  tegels.registerPlugin(aankleder.plugin);

  const verwerk = (scene: THREE.Object3D) => {
    scene.updateMatrixWorld(true);
    scene.traverse((deel) => {
      if (!(deel instanceof THREE.Mesh)) return;
      const matrix = new THREE.Matrix4().multiplyMatrices(wereldNaarStation, deel.matrixWorld);
      if (maaiveld === null) maaiveld = zoekMaaiveld(deel, matrix);
      deel.material = splitsOverSpoor(deel, matrix, spoorpunten(), perrons) ? gevels : gevels[0]!;
      deel.castShadow = deel.receiveShadow = true;
    });
    plaats();
    vraagBeeld();
  };
  luisterNaarTegels(tegels, vraagBeeld, verwerk);

  return {
    tegels,
    ververs() {
      tegels.setResolutionFromRenderer(camera, renderer);
      tegels.update();
    },
    verplaats(nieuwMidden, foto) {
      wereldNaarStation = naarStation(tegels, nieuwMidden);
      aankleder.zetPlek(nieuwMidden, foto, fotomaat);
      maaiveld = maaiveldVan(tegels.group, wereldNaarStation) ?? maaiveld;
      torens.verplaats(nieuwMidden);
      plaats();
    },
    toonHal(aan) {
      gevels[1]!.visible = aan;
    },
    zetLampen(sterkte) {
      stand.lampen.value = sterkte;
    },
    opruimen() {
      aankleder.stop();
      torens.opruimen();
      tegels.dispose();
      gevels.forEach((gevel) => gevel.dispose());
    },
  };
}
