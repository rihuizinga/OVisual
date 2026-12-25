import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { maakLucht } from './lucht';

const NEVEL = '#8d6a78';

/** Camera, licht en bediening. Tekent alleen als er iets verandert, dat spaart de batterij. */
export function maakToneel(canvas: HTMLCanvasElement, bijBeeld: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(NEVEL, 250, 1500);
  const lucht = maakLucht();
  const spiegeling = new THREE.PMREMGenerator(renderer);
  // De avondlucht zelf spiegelt in ramen, lak en perrontegels.
  const luchtscene = new THREE.Scene().add(lucht);
  scene.environment = spiegeling.fromScene(luchtscene, 0, 1, 5000).texture;
  scene.environmentIntensity = 1.1;
  scene.add(lucht);
  spiegeling.dispose();

  const zon = new THREE.DirectionalLight('#ffb27a', 2.6);
  zon.castShadow = true;
  zon.shadow.mapSize.set(2048, 2048);
  zon.shadow.bias = -0.0005;
  zon.shadow.normalBias = 0.05;
  Object.assign(zon.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 1, far: 500 });
  scene.add(zon, zon.target, new THREE.HemisphereLight('#8ea6e0', '#4d3c3a', 1.5));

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

  let gevraagd = 0;
  const teken = () => {
    gevraagd = 0;
    bijBeeld();
    lucht.position.copy(camera.position);
    beeld.render();
  };
  const vraagBeeld = () => {
    gevraagd ||= requestAnimationFrame(teken);
  };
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

  return {
    scene,
    camera,
    renderer,
    vraagBeeld,
    kijk(van: THREE.Vector3, naar: THREE.Vector3) {
      camera.position.copy(van);
      bediening.target.copy(naar);
      bediening.update();
      vraagBeeld();
    },
    belicht(plek: THREE.Vector3) {
      zon.target.position.copy(plek);
      zon.position.copy(plek).add(new THREE.Vector3(-170, 95, 120));
    },
    opruimen() {
      cancelAnimationFrame(gevraagd);
      maat.disconnect();
      bediening.dispose();
      scene.environment?.dispose();
      scene.traverse((deel) => {
        if (deel instanceof THREE.Mesh) deel.geometry.dispose();
      });
      beeld.dispose();
      renderer.dispose();
    },
  };
}
