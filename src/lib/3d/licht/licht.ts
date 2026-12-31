import * as THREE from 'three';
import { SNEEUW } from '../omgeving/sneeuw';
import { maakLucht } from './lucht';
import { maakNeerslag } from './neerslag';
import { geefSchaduwkaart } from './schaduwkaart';
import type { Sfeer } from './sfeer';
import { maakSpiegeling } from './spiegeling';
import { lichtProfiel } from './zuinig';

const ZONAFSTAND = 280;

function maakZon(): THREE.DirectionalLight {
  const zon = new THREE.DirectionalLight();
  if (lichtProfiel()) return zon;
  zon.castShadow = true;
  zon.shadow.mapSize.set(2048, 2048);
  zon.shadow.bias = -0.0005;
  zon.shadow.normalBias = 0.05;
  Object.assign(zon.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 600 });
  geefSchaduwkaart(zon.shadow);
  return zon;
}

interface Lichtbron {
  scene: THREE.Scene;
  nevel: THREE.Fog;
  zon: THREE.DirectionalLight;
  hemel: THREE.HemisphereLight;
  zonkant: THREE.Vector3;
}

/** In een ondergrondse hal komt al het licht van de lampen. */
function lichtOnderDeGrond({ scene, nevel, zon, hemel }: Lichtbron) {
  scene.background = nevel.color.set('#0c0d10');
  [nevel.near, nevel.far] = [60, 330];
  scene.environmentIntensity = 0.12;
  zon.intensity = 0;
  hemel.color.set('#fff1dc');
  hemel.groundColor.set('#7d766e');
  hemel.intensity = 1.5;
}

function lichtBuiten({ scene, nevel, zon, hemel, zonkant }: Lichtbron, sfeer: Sfeer) {
  scene.background = null;
  // Precies de kleur van de lucht vlak boven de horizon; elk verschil geeft daar een harde streep.
  nevel.color.copy(sfeer.horizon);
  [nevel.near, nevel.far] = sfeer.nevel;
  // De lucht is blauw, maar het licht dat van straat en gevels terugkomt niet: samen is schaduw bijna neutraal.
  scene.environmentIntensity = 0.3;
  zon.color.copy(sfeer.licht);
  zon.intensity = sfeer.lichtsterkte;
  zon.shadow.intensity = 1;
  hemel.color.copy(sfeer.boven).lerp(sfeer.horizon, 0.55).lerp(new THREE.Color('#fff8ee'), 0.55);
  hemel.groundColor.set('#6f675e');
  hemel.intensity = sfeer.hemelsterkte * 1.35;
  zonkant.copy(sfeer.zon);
}

/** Zon, hemel, nevel en neerslag: alles wat de sfeer van het beeld bepaalt. */
export function maakLicht(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const nevel = new THREE.Fog('#dfe4f8', 250, 1500);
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
    zetLicht(sfeer: Sfeer, ondergronds: boolean) {
      lucht.bol.visible = !ondergronds;
      neerslag.groep.visible = !ondergronds && (sfeer.weer?.sterkte ?? 0) > 0;
      neerslag.zetWeer(sfeer.weer, sfeer.lampen);
      const zetStijl = ondergronds ? lichtOnderDeGrond : lichtBuiten;
      zetStijl({ scene, nevel, zon, hemel, zonkant }, sfeer);
      SNEEUW.value = sfeer.weer?.neerslag === 'sneeuw' ? 1 : 0;
      belicht(zon.target.position.clone());
    },
    zetOnderKap: (onder: boolean) => neerslag.zetVrij(onder ? 15 : 0),
    zetDak: neerslag.zetDak,
    volgCamera(camera: THREE.Camera) {
      lucht.bol.position.copy(camera.position);
      neerslag.zetTijd((performance.now() / 1000) % 3600);
    },
    opruimen() {
      neerslag.groep.visible = false;
      zon.dispose();
      spiegeling.opruimen();
    },
  };
}
