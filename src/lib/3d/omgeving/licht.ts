import * as THREE from 'three';
import { maakLucht } from './lucht';
import { maakNeerslag } from './neerslag';
import type { Sfeer } from './sfeer';
import { maakSpiegeling } from './spiegeling';

const KAARTLUCHT = '#dfe4f8';
const ZONAFSTAND = 280;
const KAARTZON = new THREE.Vector3(-0.5, 0.7, 0.5);

function maakZon(): THREE.DirectionalLight {
  const zon = new THREE.DirectionalLight();
  zon.castShadow = true;
  zon.shadow.mapSize.set(2048, 2048);
  zon.shadow.bias = -0.0005;
  zon.shadow.normalBias = 0.05;
  Object.assign(zon.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 600 });
  return zon;
}

interface Lichtbron {
  scene: THREE.Scene;
  nevel: THREE.Fog;
  zon: THREE.DirectionalLight;
  hemel: THREE.HemisphereLight;
  zonkant: THREE.Vector3;
}

function lichtAlsKaart({ scene, nevel, zon, hemel, zonkant }: Lichtbron, sfeer: Sfeer) {
  scene.background = nevel.color.set(KAARTLUCHT);
  [nevel.near, nevel.far] = [600, 1800];
  scene.environmentIntensity = 0;
  zon.color.set('#fffaf0');
  zon.intensity = 2.1;
  zon.shadow.intensity = 0.3;
  hemel.color.set('#ffffff');
  hemel.groundColor.set('#cfc6ea');
  hemel.intensity = 2;
  // Ook 's nachts blijft de kaart leesbaar; overdag kloppen de schaduwen.
  zonkant.copy(sfeer.lampen < 0.5 ? sfeer.zon : KAARTZON).setY(Math.max(0.55, sfeer.zon.y)).normalize();
}

function lichtInHetEcht({ scene, nevel, zon, hemel, zonkant }: Lichtbron, sfeer: Sfeer) {
  scene.background = null;
  nevel.color.copy(sfeer.horizon).lerp(sfeer.boven, 0.35);
  [nevel.near, nevel.far] = sfeer.nevel;
  scene.environmentIntensity = 0.9;
  zon.color.copy(sfeer.licht);
  zon.intensity = sfeer.lichtsterkte;
  zon.shadow.intensity = 1;
  hemel.color.copy(sfeer.boven).lerp(new THREE.Color('#ffffff'), 0.35);
  hemel.groundColor.set('#57504c');
  hemel.intensity = sfeer.hemelsterkte;
  zonkant.copy(sfeer.zon);
}

/** Zon, hemel, nevel en neerslag: alles wat de sfeer van het beeld bepaalt. */
export function maakLicht(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const nevel = new THREE.Fog(KAARTLUCHT, 250, 1500);
  const lucht = maakLucht();
  const neerslag = maakNeerslag();
  const zon = maakZon();
  const hemel = new THREE.HemisphereLight();
  const zonkant = new THREE.Vector3(0, 1, 0);
  const spiegeling = maakSpiegeling(scene, renderer);
  scene.fog = nevel;
  scene.add(zon, zon.target, hemel, lucht.bol, neerslag.groep);

  function belicht(plek: THREE.Vector3) {
    zon.target.position.copy(plek);
    zon.position.copy(plek).addScaledVector(zonkant, ZONAFSTAND);
  }

  return {
    belicht,
    beweegt: () => neerslag.groep.visible,
    zetHemel(sfeer: Sfeer) {
      lucht.zetSfeer(sfeer);
      spiegeling.ververs(lucht.bol);
    },
    zetLicht(sfeer: Sfeer, kaart: boolean) {
      lucht.bol.visible = !kaart;
      neerslag.groep.visible = !kaart && (sfeer.weer?.sterkte ?? 0) > 0;
      neerslag.zetWeer(sfeer.weer, sfeer.lampen);
      const zetStijl = kaart ? lichtAlsKaart : lichtInHetEcht;
      zetStijl({ scene, nevel, zon, hemel, zonkant }, sfeer);
      belicht(zon.target.position.clone());
    },
    zetOnderKap: (onder: boolean) => neerslag.zetVrij(onder ? 15 : 0),
    volgCamera(camera: THREE.Camera) {
      lucht.bol.position.copy(camera.position);
      neerslag.zetTijd((performance.now() / 1000) % 3600);
    },
    opruimen() {
      neerslag.groep.visible = false;
      spiegeling.opruimen();
    },
  };
}
