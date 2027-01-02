import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { magBewegen } from '../../beweging';
import { maakLicht } from '../licht/licht';
import type { Sfeer } from '../licht/sfeer';
import { maakTekenaar } from '../licht/tekenaar';
import { lichtProfiel, scherpst } from '../licht/zuinig';
import { NAT, natVan } from '../materiaal/weerstand';

/** De tekenaar van elk 3D-beeld, met dezelfde kleuren en schaduwen. */
export function maakRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, logarithmicDepthBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, scherpst()));
  // Vragen of alles goed ging, laat de telefoon wachten. Een fout zien we bij het bouwen al.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !lichtProfiel();
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

/**
 * Geeft het geheugen van de grafische kaart meteen terug. Een telefoon wacht daar anders lang mee, en sluit de pagina als
 * het volgende 3D-scherm er al bij komt. Staat het canvas nog op de pagina, dan wordt het zo weer gebruikt.
 */
export function laatLos(renderer: THREE.WebGLRenderer) {
  renderer.dispose();
  setTimeout(() => {
    if (!renderer.domElement.isConnected) renderer.forceContextLoss();
  }, 0);
}

const LAAGSTE_CAMERA_Y = 1.5;

interface Beweging {
  /** Loopt voor elk beeld. */
  bijBeeld: () => void;
  /** Beweegt er iets in de scène? Dan blijven de beelden komen. */
  beweegt: () => boolean;
  /** Staat er iets voor het hele beeld? Dan hoeven we niet te tekenen. */
  achterScherm?: () => boolean;
}

/** Scène met camera, bediening en licht; de basis van elk 3D-beeld. */
export function maakToneel(canvas: HTMLCanvasElement, { bijBeeld, beweegt, achterScherm }: Beweging) {
  const renderer = maakRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 4000);
  const licht = maakLicht(scene, renderer);
  const { vraagBeeld, maakKlaar, opruimen } = maakTekenaar({
    renderer, scene, camera, achterScherm,
    beweegt: () => (magBewegen() && licht.beweegt()) || beweegt(),
    vooraf() {
      bijBeeld();
      blijfBovenDeGrond();
      licht.volgCamera(camera);
    },
  });

  const bediening = new OrbitControls(camera, canvas);
  // Met twee vingers schuif je over de grond, niet erdoorheen.
  bediening.screenSpacePanning = false;
  bediening.maxPolarAngle = Math.PI / 2 - 0.02;
  bediening.minDistance = 3;
  bediening.maxDistance = 900;
  bediening.addEventListener('change', vraagBeeld);

  let ondergronds = false;
  function blijfBovenDeGrond() {
    if (ondergronds || camera.position.y >= LAAGSTE_CAMERA_Y) return;
    camera.position.y = LAAGSTE_CAMERA_Y;
    if (bediening.enabled) camera.lookAt(bediening.target);
  }

  // Voor metingen en tests; zit niet in de app die online staat.
  if (import.meta.env.DEV) Object.assign(window, { toneel: { renderer, scene, camera } });

  return {
    scene, camera, renderer, bediening,
    vraagBeeld, maakKlaar,
    /** Alleen voor wie echt door een gang onder het spoor loopt. */
    zetOndergronds(aan: boolean) {
      ondergronds = aan;
    },
    belicht: licht.belicht,
    zetHemel: licht.zetHemel,
    zetOnderKap: licht.zetOnderKap,
    zetDak: licht.zetDak,
    zetLicht(sfeer: Sfeer, ondergronds: boolean) {
      licht.zetLicht(sfeer, ondergronds);
      NAT.value = natVan(sfeer.weer);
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
      scene.clear();
      laatLos(renderer);
    },
  };
}

export type Toneel = ReturnType<typeof maakToneel>;
