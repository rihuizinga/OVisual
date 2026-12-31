import { isZuinig } from '../licht/zuinig';
import { TilesRenderer } from '3d-tiles-renderer';
import { GLTFExtensionsPlugin } from '3d-tiles-renderer/plugins';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Coordinaat } from '@/services/ov/types';
import type { Toneel } from './toneel';
import type { Punt } from '../spoor/spoorpad';
import { kaartschaal, STRAAL_M } from '../spoor/wereld';
import { TORENS } from './bijzonder';
import { isTorengroep, maakTorengroep } from './bijzonder/torengroep';
import { maakAankleder } from './pand/aankleden';
import { maakLigging } from './pand/ligging';
import { maakPandmateriaal } from './pand/materiaal';
import { beperkGeheugen, maakBlik } from './zicht/kijkbereik';
import { naarStationsmeters, splitsOverSpoor, terugNaarBegin } from './gebouwtegel';
import { haalOpnieuwNaUitval, vergeetBestand, vergeetTegels } from './loslaten';
import { maakDakhoogte } from './zicht/dakhoogte';
import { maakBlikrichting, maakVakkiezer } from './zicht/schaduwbereik';
import { isVak, knipInVakken } from './vakken';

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
  /** Geeft het geheugen terug, bijvoorbeeld als je trein vertrokken is. Roep je daarna `ververs` aan, dan komt alles opnieuw binnen. */
  laatLos: () => void;
  /** Haalt op wat deze ogen zien in plaats van je eigen camera, om een plek alvast klaar te zetten. `null` zet het terug. */
  kijkRond: (ogen: readonly THREE.PerspectiveCamera[] | null) => void;
  /** Hoe hoog het gebouw op deze plek is, in meters; min oneindig als er niets staat. */
  dakhoogte: (x: number, z: number) => number;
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
  /**
   * De spoorpunten en perrons horen bij een plek op de kaart, zoals een station: ze blijven gemeten vanaf het eerste middelpunt.
   * Zonder dit horen ze bij het middelpunt van nu, zoals de baan voor een rijdende trein.
   */
  vast?: boolean;
  perrons: readonly Punt[][];
  toneel: Pick<Toneel, 'camera' | 'renderer' | 'vraagBeeld'>;
}

/** Van wereldcoördinaten naar meters op de kaart rond het midden: x oost, y omhoog, z zuid. */
export function naarStation(tegels: Pick<TilesRenderer, 'ellipsoid'>, { lat, lng }: Coordinaat): THREE.Matrix4 {
  const matrix = new THREE.Matrix4();
  tegels.ellipsoid.getEastNorthUpFrame(THREE.MathUtils.degToRad(lat), THREE.MathUtils.degToRad(lng), 0, matrix);
  const assen = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
  const { x, z } = kaartschaal(lat);
  return matrix.invert().premultiply(assen).premultiply(new THREE.Matrix4().makeScale(x, 1, z));
}

function maakTegels({ camera, renderer }: Pick<Toneel, 'camera' | 'renderer'>) {
  const tegels = new TilesRenderer(BRON);
  tegels.registerPlugin(new GLTFExtensionsPlugin({ meshoptDecoder: MeshoptDecoder }));
  beperkGeheugen(tegels);
  if (isZuinig()) {
    tegels.downloadQueue.maxJobs = Math.min(4, tegels.downloadQueue.maxJobs);
    tegels.parseQueue.maxJobs = 1;
  }
  const blik = maakBlik(tegels, camera, renderer);
  // Hoger lijkt winst, maar dan verdwijnen hele gebouwen in de verte: bekeken met 40 en 64, van de straat en van bovenaf.
  tegels.errorTarget = 24;
  return {
    tegels,
    /** Wat anderen over de voorraad te zeggen hebben. */
    voorraad: { kijkRond: blik.kijkRond, laatLos: () => vergeetTegels(tegels) },
    haalOp() {
      blik.volg();
      tegels.update();
    },
  };
}

/** Tegels komen druppelsgewijs binnen; blijf kijken tot alles er is. */
function luisterNaarTegels(
  tegels: TilesRenderer, { renderer, vraagBeeld }: Opzet['toneel'], verwerk: (scene: THREE.Object3D) => void, bijAlles: () => void,
) {
  const klaar = () => {
    bijAlles();
    vraagBeeld();
  };
  const bijModel = ({ scene, tile }: { scene: unknown; tile: unknown }) => {
    // Zonder dit blijft van elk stuk stad ook het hele opgehaalde bestand in het geheugen, samen tientallen megabytes.
    vergeetBestand(tile);
    verwerk(scene as THREE.Object3D);
  };
  tegels.addEventListener('tiles-load-end', klaar);
  tegels.addEventListener('needs-update', vraagBeeld);
  tegels.addEventListener('needs-render', vraagBeeld);
  tegels.addEventListener('load-model', bijModel);
  const stop = haalOpnieuwNaUitval(renderer.domElement, tegels, vraagBeeld);
  return () => {
    stop();
    // De browser houdt de laatste gebouwen soms vast. Via deze luisteraars zou dan de hele oude wereld in het geheugen blijven.
    tegels.removeEventListener('tiles-load-end', klaar);
    tegels.removeEventListener('needs-update', vraagBeeld);
    tegels.removeEventListener('needs-render', vraagBeeld);
    tegels.removeEventListener('load-model', bijModel);
  };
}

/** Houdt bij waar de gebouwen en torens staan ten opzichte van het middelpunt. */
function maakPlek(tegels: TilesRenderer, midden: Coordinaat, torens: ReturnType<typeof maakTorengroep>) {
  const ligging = maakLigging(tegels.group);
  const plaats = () => {
    ligging.plaats();
    torens.plaats(ligging.wereldNaarStation(), ligging.maaiveld());
  };
  const verplaats = (nieuwMidden: Coordinaat) => {
    ligging.verplaats(naarStation(tegels, nieuwMidden));
    torens.verplaats(nieuwMidden);
    plaats();
  };
  tegels.addEventListener('dispose-model', ({ scene }) => ligging.vergeet(scene as THREE.Object3D));
  verplaats(midden);
  return { ...ligging, plaats, verplaats, toonTorens: torens.toon, ververs: torens.ververs, opruimen: torens.opruimen };
}

/** Vooraf verzameld, want tijdens het verwerken komen er vakken bij. */
function meshesIn(scene: THREE.Object3D): THREE.Mesh[] {
  const delen: THREE.Mesh[] = [];
  scene.traverse((deel) => deel instanceof THREE.Mesh && delen.push(deel));
  return delen;
}

/** Echte gebouwvormen van het Kadaster, met het station als middelpunt. */
export function laadGebouwen(opzet: Opzet): Gebouwen {
  const { midden, luchtfoto, fotomaat = STRAAL_M * 2, vrij = 0, spoorpunten, vast, perrons, toneel } = opzet;
  const { camera, vraagBeeld } = toneel;
  const { tegels, haalOp, voorraad } = maakTegels(toneel);
  const stand = { lampen: { value: 0 }, vrij: { value: vrij } };
  const gevels = [false, true].map((hal) => maakPandmateriaal(hal, stand));
  const plek = maakPlek(tegels, midden, maakTorengroep(tegels.group, TORENS, gevels[0]!, stand));
  let naarBegin = new THREE.Matrix4();
  const geefMateriaal = (deel: THREE.Mesh) => {
    const matrix = naarBegin.clone().multiply(naarStationsmeters(deel, tegels.group, plek.wereldNaarStation()));
    deel.material = splitsOverSpoor(deel, matrix, spoorpunten(), perrons) ? gevels : gevels[0]!;
    knipInVakken(deel);
  };
  const aankleder = maakAankleder({
    wereldNaarStation: plek.wereldNaarStation, zetNeer: plek.zet, camera: () => camera.position,
    bijNieuweVorm(deel) {
      geefMateriaal(deel);
      plek.plaats();
      vraagBeeld();
    },
  });
  aankleder.zetPlek(midden, luchtfoto, fotomaat);
  tegels.registerPlugin(aankleder.plugin);

  const verwerk = (scene: THREE.Object3D) => {
    scene.updateMatrixWorld(true);
    meshesIn(scene).forEach(geefMateriaal);
    plek.plaats();
    vraagBeeld();
  };
  const stopLuisteren = luisterNaarTegels(tegels, toneel, verwerk, plek.toonTorens);
  const kiesVakken = maakVakkiezer(tegels.group, isVak);
  let gestopt = false;

  return {
    ...voorraad, tegels, dakhoogte: maakDakhoogte(tegels.group, isTorengroep),
    ververs() {
      if (gestopt) return;
      haalOp();
      const bezig = kiesVakken(camera.position, maakBlikrichting(camera));
      if (plek.ververs(camera.position) || bezig) vraagBeeld();
    },
    verplaats(nieuwMidden, foto) {
      if (vast) naarBegin = terugNaarBegin(midden, nieuwMidden);
      plek.verplaats(nieuwMidden);
      aankleder.zetPlek(nieuwMidden, foto, fotomaat);
    },
    toonHal: (aan) => (gevels[1]!.visible = aan),
    zetLampen: (sterkte) => (stand.lampen.value = sterkte),
    opruimen() {
      gestopt = true;
      stopLuisteren();
      aankleder.stop();
      plek.opruimen();
      tegels.dispose();
      gevels.forEach((gevel) => gevel.dispose());
    },
  };
}
