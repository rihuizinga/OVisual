import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { maakLicht } from './licht';
import type { Sfeer } from './sfeer';
import { maakTekenaar } from './tekenaar';

function maakRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

interface Beweging {
  /** Loopt voor elk beeld. */
  bijBeeld: () => void;
  /** Beweegt er iets in de scène? Dan blijven de beelden komen. */
  beweegt: () => boolean;
}

/** Scène met camera, bediening en licht; de basis van elk 3D-beeld. */
export function maakToneel(canvas: HTMLCanvasElement, { bijBeeld, beweegt }: Beweging) {
  const renderer = maakRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 4000);
  const licht = maakLicht(scene, renderer);
  const { vraagBeeld, zetGloed, opruimen } = maakTekenaar({
    renderer, scene, camera,
    beweegt: () => licht.beweegt() || beweegt(),
    vooraf() {
      bijBeeld();
      licht.volgCamera(camera);
    },
  });

  const bediening = new OrbitControls(camera, canvas);
  bediening.maxPolarAngle = Math.PI / 2 - 0.02;
  bediening.minDistance = 3;
  bediening.maxDistance = 900;
  bediening.addEventListener('change', vraagBeeld);

  return {
    scene,
    camera,
    renderer,
    bediening,
    vraagBeeld,
    belicht: licht.belicht,
    zetHemel: licht.zetHemel,
    zetOnderKap: licht.zetOnderKap,
    /** Echt licht en weer, of het heldere licht van de kaart. */
    zetLicht(sfeer: Sfeer, alsKaart: boolean) {
      renderer.toneMapping = alsKaart ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
      zetGloed(!alsKaart);
      licht.zetLicht(sfeer, alsKaart);
      vraagBeeld();
    },
    kijk(van: THREE.Vector3, naar: THREE.Vector3) {
      camera.position.copy(van);
      bediening.target.copy(naar);
      bediening.update();
      vraagBeeld();
    },
    opruimen() {
      opruimen();
      bediening.dispose();
      licht.opruimen();
      scene.traverse((deel) => {
        if (deel instanceof THREE.Mesh || deel instanceof THREE.LineSegments) deel.geometry.dispose();
      });
      renderer.dispose();
    },
  };
}

export type Toneel = ReturnType<typeof maakToneel>;
