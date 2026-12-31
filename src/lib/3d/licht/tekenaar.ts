import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FILMKLEUR } from './filmkleur';
import { maakScherpte } from './scherpte';
import { rechtstreeks } from './zuinig';

const BEWEGING_MS = 33;
/** Schaduwen kosten bijna een heel extra beeld: tien keer per seconde is genoeg, en op een trager toestel vijf keer. */
const [SCHADUW_MS, SCHADUW_TRAAG_MS] = [100, 200];

interface Opzet {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Loopt vlak voor elk beeld. */
  vooraf: () => void;
  /** Is er iets dat vanzelf beweegt, zoals regen of lopende pijlen? */
  beweegt: () => boolean;
  /** Staat er iets voor het hele beeld, dan loopt alles door maar tekenen we niet. Dan is het toestel vrij om te laden. */
  achterScherm?: () => boolean;
}

/** Vanaf deze helderheid gloeit iets, en feller dan het tweede getal telt niet: anders verdwijnt een hele gevel in één spiegeling. */
const [GLOED_VANAF, GLOED_TOT] = [1.2, 3];

export function maakGloed(): UnrealBloomPass {
  const gloed = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.5, GLOED_VANAF);
  const { materialHighPassFilter: filter } = gloed;
  // De bron begrenst al, maar pas bij 65504; wie dit niet vindt na een nieuwe versie van three.js, ziet weer te veel gloed.
  filter.fragmentShader = filter.fragmentShader.replace('65504.0', GLOED_TOT.toFixed(1));
  return gloed;
}

/**
 * Alleen het vel waar de wereld op getekend wordt, heeft gladde randen en diepte nodig. Het tweede vel is voor de
 * nabewerking; op een telefoon scheelt dat tientallen megabytes. Klopt zolang een even aantal stappen de vellen omwisselt.
 */
export function zonderRandglad(vel: THREE.WebGLRenderTarget) {
  vel.samples = 0;
  vel.depthBuffer = false;
}

/**
 * Maakt alles in de scène vast klaar voor de grafische kaart, terwijl de pagina gewoon blijft reageren. Anders gebeurt dat bij het
 * eerste beeld, en staat alles even stil. Het vel telt mee: voor een ander vel zou de kaart het werk daarna opnieuw doen.
 */
async function maakKlaar({ renderer, scene, camera }: Pick<Opzet, 'renderer' | 'scene' | 'camera'>, vel: THREE.WebGLRenderTarget | null) {
  renderer.setRenderTarget(vel);
  const klaar = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await klaar;
}

function maakNabewerking({ renderer, scene, camera }: Pick<Opzet, 'renderer' | 'scene' | 'camera'>) {
  const beeld = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  zonderRandglad(beeld.writeBuffer);
  beeld.addPass(new RenderPass(scene, camera));
  beeld.addPass(maakGloed());
  beeld.addPass(new OutputPass());
  beeld.addPass(new ShaderPass(FILMKLEUR));

  return beeld;
}

/** Tekent alleen als er iets verandert, dat spaart de batterij. */
export function maakTekenaar({ renderer, scene, camera, vooraf, beweegt, achterScherm = () => false }: Opzet) {
  // Meteen naar het canvas. Alleen de uitgebreide stand maakt de twee HDR-buffers en de gloed aan.
  const beeld = rechtstreeks() ? null : maakNabewerking({ renderer, scene, camera });
  const scherpst = renderer.getPixelRatio();
  const meetScherpte = maakScherpte(scherpst);
  renderer.shadowMap.autoUpdate = false;
  let laatsteSchaduw = 0;
  let gevraagd = 0;
  let volgende: ReturnType<typeof setTimeout> | undefined;
  const teken = () => {
    gevraagd = 0;
    vooraf();
    const nu = performance.now();
    const gaatDoor = beweegt();
    clearTimeout(volgende);
    if (gaatDoor) volgende = setTimeout(vraagBeeld, BEWEGING_MS);
    if (achterScherm()) return scene.updateMatrixWorld();
    // Het laatste beeld blijft staan, dus dat krijgt altijd de juiste schaduw.
    if (!gaatDoor || nu - laatsteSchaduw > (!beeld || renderer.getPixelRatio() < scherpst ? SCHADUW_TRAAG_MS : SCHADUW_MS)) {
      renderer.shadowMap.needsUpdate = true;
      laatsteSchaduw = nu;
    }
    if (beeld) beeld.render();
    else renderer.render(scene, camera);
    // Is het volgende beeld nu al gevraagd, dan loopt het onafgebroken door.
    const scherpte = meetScherpte(nu, gaatDoor && gevraagd !== 0);
    if (scherpte) {
      renderer.setPixelRatio(scherpte);
      beeld?.setPixelRatio(scherpte);
    }
  };
  function vraagBeeld() {
    gevraagd ||= requestAnimationFrame(teken);
  }

  const canvas = renderer.domElement;
  const maat = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    beeld?.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    vraagBeeld();
  });
  maat.observe(canvas);

  return {
    vraagBeeld,
    maakKlaar: () => maakKlaar({ renderer, scene, camera }, beeld?.readBuffer ?? null),
    opruimen() {
      clearTimeout(volgende);
      cancelAnimationFrame(gevraagd);
      maat.disconnect();
      if (!beeld) return;
      for (const stap of beeld.passes) stap.dispose();
      beeld.dispose();
    },
  };
}
