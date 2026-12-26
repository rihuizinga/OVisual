import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FILMKLEUR } from './filmkleur';
import { maakScherpte } from './scherpte';

const BEWEGING_MS = 33;
/** Schaduwen kosten bijna een heel extra beeld; tien keer per seconde is genoeg. */
const SCHADUW_MS = 100;

interface Opzet {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Loopt vlak voor elk beeld. */
  vooraf: () => void;
  /** Is er iets dat vanzelf beweegt, zoals regen of lopende pijlen? */
  beweegt: () => boolean;
}

/** Tekent alleen als er iets verandert, dat spaart de batterij. */
export function maakTekenaar({ renderer, scene, camera, vooraf, beweegt }: Opzet) {
  const beeld = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  beeld.addPass(new RenderPass(scene, camera));
  beeld.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.5, 0.95));
  beeld.addPass(new OutputPass());
  beeld.addPass(new ShaderPass(FILMKLEUR));

  const meetScherpte = maakScherpte(renderer.getPixelRatio());
  renderer.shadowMap.autoUpdate = false;
  let laatsteSchaduw = 0;
  let gevraagd = 0;
  let volgende: ReturnType<typeof setTimeout> | undefined;
  const teken = () => {
    gevraagd = 0;
    vooraf();
    const nu = performance.now();
    const gaatDoor = beweegt();
    // Het laatste beeld blijft staan, dus dat krijgt altijd de juiste schaduw.
    if (!gaatDoor || nu - laatsteSchaduw > SCHADUW_MS) {
      renderer.shadowMap.needsUpdate = true;
      laatsteSchaduw = nu;
    }
    beeld.render();
    const scherpte = gaatDoor ? meetScherpte(nu) : null;
    if (scherpte) {
      renderer.setPixelRatio(scherpte);
      beeld.setPixelRatio(scherpte);
    }
    clearTimeout(volgende);
    if (gaatDoor) volgende = setTimeout(vraagBeeld, BEWEGING_MS);
  };
  function vraagBeeld() {
    gevraagd ||= requestAnimationFrame(teken);
  }

  const canvas = renderer.domElement;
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
    vraagBeeld,
    opruimen() {
      clearTimeout(volgende);
      cancelAnimationFrame(gevraagd);
      maat.disconnect();
      beeld.dispose();
    },
  };
}
