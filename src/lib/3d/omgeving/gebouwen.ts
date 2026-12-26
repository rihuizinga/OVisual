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
import { meetStraat } from './pand/hoogte';
import { maakPandmateriaal } from './pand/materiaal';
import { beperkGeheugen, maakKiescamera } from './kijkbereik';
import type { Tegelvorm } from './pand/typen';
import { splitsOverSpoor, zoekMaaiveld } from './gebouwtegel';
import { maakVakkiezer } from './schaduwbereik';
import { isVak, knipInVakken } from './vakken';

/** Hoogte van de straat boven de ellipsoïde zolang we die niet gemeten hebben; past bij het westen van Nederland. */
const GEWOON_MAAIVELD_M = 46;
const BRON = 'https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/gebouwen/3dtiles';

export interface Gebouwen {
  tegels: TilesRenderer;
  /** Voor elk beeld. Na het opruimen doet dit niets: anders haalt een laatste beeld alle tegels opnieuw op. */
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

function maakTegels({ camera, renderer }: Pick<Toneel, 'camera' | 'renderer'>) {
  const kies = maakKiescamera(camera);
  const tegels = new TilesRenderer(BRON);
  tegels.registerPlugin(new GLTFExtensionsPlugin({ meshoptDecoder: MeshoptDecoder }));
  beperkGeheugen(tegels);
  tegels.setCamera(kies.camera);
  // Hoger lijkt winst, maar dan verdwijnen hele gebouwen in de verte: bekeken met 40 en 64, van de straat en van bovenaf.
  tegels.errorTarget = 24;
  return {
    tegels,
    haalOp() {
      kies.volg();
      tegels.setResolutionFromRenderer(kies.camera, renderer);
      tegels.update();
    },
  };
}

/** Tegels komen druppelsgewijs binnen; blijf kijken tot alles er is. */
function luisterNaarTegels(
  tegels: TilesRenderer, vraagBeeld: () => void, verwerk: (scene: THREE.Object3D) => void, bijAlles: () => void,
) {
  tegels.addEventListener('tiles-load-end', () => {
    bijAlles();
    vraagBeeld();
  });
  tegels.addEventListener('needs-update', vraagBeeld);
  tegels.addEventListener('needs-render', vraagBeeld);
  tegels.addEventListener('load-model', ({ scene }) => verwerk(scene as THREE.Object3D));
}

/** Houdt bij waar de gebouwen staan ten opzichte van het middelpunt, met de straat op hoogte nul. */
function maakPlek(tegels: TilesRenderer, midden: Coordinaat, torens: ReturnType<typeof maakTorengroep>) {
  const { group } = tegels;
  let naarMidden = naarStation(tegels, midden);
  let maaiveld: number | null = null;
  const plaats = () => {
    torens.plaats(naarMidden, maaiveld ?? GEWOON_MAAIVELD_M);
    group.matrix.makeTranslation(0, -(maaiveld ?? GEWOON_MAAIVELD_M), 0).multiply(naarMidden);
    group.updateMatrixWorld(true);
  };
  group.matrixAutoUpdate = false;
  torens.verplaats(midden);
  plaats();
  return {
    plaats,
    wereldNaarStation: () => naarMidden,
    straathoogte: (tegel: Tegelvorm) => maaiveld ??= meetStraat(tegel),
    verplaats(nieuwMidden: Coordinaat) {
      naarMidden = naarStation(tegels, nieuwMidden);
      maaiveld = maaiveldVan(group, naarMidden) ?? maaiveld;
      torens.verplaats(nieuwMidden);
      plaats();
    },
    toonTorens: torens.toon,
    opruimen: torens.opruimen,
  };
}

/** Vooraf verzameld, want tijdens het verwerken komen er vakken bij. */
function meshesIn(scene: THREE.Object3D): THREE.Mesh[] {
  const delen: THREE.Mesh[] = [];
  scene.traverse((deel) => deel instanceof THREE.Mesh && delen.push(deel));
  return delen;
}

/** Echte gebouwvormen van het Kadaster, met het station als middelpunt. */
export function laadGebouwen({ midden, luchtfoto, fotomaat = STRAAL_M * 2, vrij = 0, spoorpunten, perrons, toneel }: Opzet): Gebouwen {
  const { camera, vraagBeeld } = toneel;
  const { tegels, haalOp } = maakTegels(toneel);
  const lampen = { value: 0 };
  const stand = { lampen, vrij: { value: vrij } };
  const gevels = [false, true].map((hal) => maakPandmateriaal(hal, stand));
  const plek = maakPlek(tegels, midden, maakTorengroep(tegels.group, TORENS, gevels[0]!, stand));
  const geefMateriaal = (deel: THREE.Mesh, matrix: THREE.Matrix4) => {
    deel.material = splitsOverSpoor(deel, matrix, spoorpunten(), perrons) ? gevels : gevels[0]!;
    knipInVakken(deel);
  };
  const aankleder = maakAankleder({
    wereldNaarStation: plek.wereldNaarStation,
    straathoogte: plek.straathoogte,
    bijNieuweVorm(deel) {
      geefMateriaal(deel, new THREE.Matrix4());
      plek.plaats();
      vraagBeeld();
    },
  });
  aankleder.zetPlek(midden, luchtfoto, fotomaat);
  tegels.registerPlugin(aankleder.plugin);

  const verwerk = (scene: THREE.Object3D) => {
    scene.updateMatrixWorld(true);
    for (const deel of meshesIn(scene)) {
      const matrix = new THREE.Matrix4().multiplyMatrices(plek.wereldNaarStation(), deel.matrixWorld);
      geefMateriaal(deel, matrix);
    }
    plek.plaats();
    vraagBeeld();
  };
  luisterNaarTegels(tegels, vraagBeeld, verwerk, plek.toonTorens);
  const kiesVakken = maakVakkiezer(tegels.group, isVak);
  let gestopt = false;

  return {
    tegels,
    ververs() {
      if (gestopt) return;
      haalOp();
      kiesVakken(camera.position);
    },
    verplaats(nieuwMidden, foto) {
      plek.verplaats(nieuwMidden);
      aankleder.zetPlek(nieuwMidden, foto, fotomaat);
    },
    toonHal(aan) {
      gevels[1]!.visible = aan;
    },
    zetLampen(sterkte) {
      lampen.value = sterkte;
    },
    opruimen() {
      gestopt = true;
      aankleder.stop();
      plek.opruimen();
      tegels.dispose();
      gevels.forEach((gevel) => gevel.dispose());
    },
  };
}
