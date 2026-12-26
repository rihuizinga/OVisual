import * as THREE from 'three';
import type { Toneel } from '../omgeving/toneel';
import { PERRON_Y } from '../spoor/wereld';
import { zetStap, type Loopgebied, type Loopinvoer, type Loopstand } from './loper';

const OOGHOOGTE = PERRON_Y + 1.68;
const DRAAI_PER_PX = 0.0055;
/** Zo ver vegen is op volle snelheid lopen. */
const VOL_TEMPO_PX = 90;
const DODE_ZONE_PX = 10;
const STIL: Loopinvoer = { vooruit: 0, draai: 0 };

/** Lopen op ooghoogte: veeg omhoog of omlaag en houd vast om te lopen, veeg opzij om te draaien. */
export function maakWandelaar(canvas: HTMLCanvasElement, { camera, bediening, vraagBeeld }: Toneel, buiten: Loopgebied) {
  let gebied = buiten;
  let stand: Loopstand | null = null;
  let invoer = STIL;
  let vorige = 0;
  let veegBegin: number | null = null;

  function zetCamera() {
    if (!stand) return;
    camera.position.set(stand.x, OOGHOOGTE, stand.z);
    camera.rotation.set(0, -stand.hoek, 0, 'YXZ');
  }

  function stuur(nieuw: Loopinvoer) {
    invoer = nieuw;
    vorige = performance.now();
    vraagBeeld();
  }

  function raak(event: PointerEvent) {
    if (!stand || !event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    veegBegin = event.clientY;
  }

  function veeg(event: PointerEvent) {
    if (!stand || veegBegin === null || !event.isPrimary) return;
    stand = { ...stand, hoek: stand.hoek + event.movementX * DRAAI_PER_PX };
    const omhoog = veegBegin - event.clientY;
    const tempo = Math.abs(omhoog) < DODE_ZONE_PX ? 0 : THREE.MathUtils.clamp(omhoog / VOL_TEMPO_PX, -1, 1);
    if (tempo !== invoer.vooruit) stuur({ vooruit: tempo, draai: 0 });
    vraagBeeld();
  }

  function laatLos() {
    if (veegBegin === null) return;
    veegBegin = null;
    stuur(STIL);
  }

  const luisteraars = { pointerdown: raak, pointermove: veeg, pointerup: laatLos, pointercancel: laatLos };
  const soorten = Object.keys(luisteraars) as (keyof typeof luisteraars)[];
  for (const soort of soorten) canvas.addEventListener(soort, luisteraars[soort]);

  return {
    /** Begin met lopen op deze plek, of stop met null. */
    zet(nieuw: Loopstand | null, waar: Loopgebied = buiten) {
      gebied = waar;
      stand = nieuw;
      veegBegin = null;
      invoer = STIL;
      bediening.enabled = !nieuw;
      vraagBeeld();
    },
    stuur,
    plek: () => stand,
    beweegt: () => stand !== null && (invoer.vooruit !== 0 || invoer.draai !== 0),
    ververs() {
      const nu = performance.now();
      if (stand) stand = zetStap(stand, invoer, Math.min(0.1, (nu - vorige) / 1000), gebied);
      vorige = nu;
      zetCamera();
    },
    opruimen() {
      for (const soort of soorten) canvas.removeEventListener(soort, luisteraars[soort]);
    },
  };
}
