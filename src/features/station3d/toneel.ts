import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { maakLucht } from './lucht';
import { maakNeerslag } from './neerslag';
import type { Sfeer } from './sfeer';

const KAARTLUCHT = '#dfe4f8';
const NEERSLAG_MS = 33;

/** Camera, licht en bediening. Tekent alleen als er iets verandert, dat spaart de batterij. */
export function maakToneel(canvas: HTMLCanvasElement, bijBeeld: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const nevel = new THREE.Fog(KAARTLUCHT, 250, 1500);
  scene.fog = nevel;
  const lucht = maakLucht();
  const neerslag = maakNeerslag();
  const spiegelscene = new THREE.Scene();
  const spiegeling = new THREE.PMREMGenerator(renderer);
  let spiegelbeeld: THREE.WebGLRenderTarget | null = null;

  const zon = new THREE.DirectionalLight();
  zon.castShadow = true;
  zon.shadow.mapSize.set(2048, 2048);
  zon.shadow.bias = -0.0005;
  zon.shadow.normalBias = 0.05;
  Object.assign(zon.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 600 });
  const hemel = new THREE.HemisphereLight();
  scene.add(zon, zon.target, hemel, lucht.bol, neerslag.groep);
  const zonkant = new THREE.Vector3(0, 1, 0);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 4000);
  const bediening = new OrbitControls(camera, canvas);
  bediening.maxPolarAngle = Math.PI / 2 - 0.02;
  bediening.minDistance = 3;
  bediening.maxDistance = 900;

  const beeld = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const gloed = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.5, 0.95);
  beeld.addPass(new RenderPass(scene, camera));
  beeld.addPass(gloed);
  beeld.addPass(new OutputPass());

  const stil = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gevraagd = 0;
  let volgende: ReturnType<typeof setTimeout> | undefined;
  const teken = () => {
    gevraagd = 0;
    bijBeeld();
    lucht.bol.position.copy(camera.position);
    neerslag.zetTijd((performance.now() / 1000) % 3600);
    beeld.render();
    clearTimeout(volgende);
    // Alleen vallende regen of sneeuw heeft doorlopend beeld nodig.
    if (neerslag.groep.visible && !stil) volgende = setTimeout(vraagBeeld, NEERSLAG_MS);
  };
  function vraagBeeld() {
    gevraagd ||= requestAnimationFrame(teken);
  }
  bediening.addEventListener('change', vraagBeeld);

  const maat = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    beeld.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    vraagBeeld();
  });
  maat.observe(canvas);

  function zetHemel(sfeer: Sfeer) {
    lucht.zetSfeer(sfeer);
    lucht.bol.position.set(0, 0, 0);
    // De actuele lucht spiegelt in ramen, lak en perrontegels.
    spiegelscene.add(lucht.bol);
    const nieuw = spiegeling.fromScene(spiegelscene, 0, 1, 5000);
    scene.add(lucht.bol);
    spiegelbeeld?.dispose();
    spiegelbeeld = nieuw;
    scene.environment = nieuw.texture;
  }

  function belicht(plek: THREE.Vector3) {
    zon.target.position.copy(plek);
    zon.position.copy(plek).addScaledVector(zonkant, 280);
  }

  return {
    scene,
    camera,
    renderer,
    vraagBeeld,
    belicht,
    zetHemel,
    /** Echt licht en weer, of het heldere licht van de kaart. */
    zetLicht(sfeer: Sfeer, alsKaart: boolean) {
      lucht.bol.visible = !alsKaart;
      gloed.enabled = !alsKaart;
      renderer.toneMapping = alsKaart ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
      neerslag.groep.visible = !alsKaart && (sfeer.weer?.sterkte ?? 0) > 0;
      neerslag.zetWeer(sfeer.weer, sfeer.lampen);
      zon.shadow.intensity = alsKaart ? 0.3 : 1;
      if (alsKaart) {
        scene.background = nevel.color.set(KAARTLUCHT);
        [nevel.near, nevel.far] = [600, 1800];
        scene.environmentIntensity = 0;
        zon.color.set('#fffaf0');
        zon.intensity = 2.1;
        hemel.color.set('#ffffff');
        hemel.groundColor.set('#cfc6ea');
        hemel.intensity = 2;
        // Ook 's nachts blijft de kaart leesbaar; overdag kloppen de schaduwen.
        zonkant.copy(sfeer.lampen < 0.5 ? sfeer.zon : new THREE.Vector3(-0.5, 0.7, 0.5)).setY(Math.max(0.55, sfeer.zon.y)).normalize();
      } else {
        scene.background = null;
        nevel.color.copy(sfeer.horizon).lerp(sfeer.boven, 0.35);
        [nevel.near, nevel.far] = sfeer.nevel;
        scene.environmentIntensity = 0.9;
        zon.color.copy(sfeer.licht);
        zon.intensity = sfeer.lichtsterkte;
        hemel.color.copy(sfeer.boven).lerp(new THREE.Color('#ffffff'), 0.35);
        hemel.groundColor.set('#57504c');
        hemel.intensity = sfeer.hemelsterkte;
        zonkant.copy(sfeer.zon);
      }
      belicht(zon.target.position.clone());
      vraagBeeld();
    },
    zetOnderKap: (onder: boolean) => neerslag.zetVrij(onder ? 15 : 0),
    kijk(van: THREE.Vector3, naar: THREE.Vector3) {
      camera.position.copy(van);
      bediening.target.copy(naar);
      bediening.update();
      vraagBeeld();
    },
    opruimen() {
      neerslag.groep.visible = false;
      clearTimeout(volgende);
      cancelAnimationFrame(gevraagd);
      maat.disconnect();
      bediening.dispose();
      spiegelbeeld?.dispose();
      spiegeling.dispose();
      scene.traverse((deel) => {
        if (deel instanceof THREE.Mesh || deel instanceof THREE.LineSegments) deel.geometry.dispose();
      });
      beeld.dispose();
      renderer.dispose();
    },
  };
}
