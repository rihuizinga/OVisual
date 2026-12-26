import type { Toneel } from '../omgeving/toneel';
import { PERRON_Y } from '../spoor/wereld';
import { zetStap, type Loopgebied, type Loopinvoer, type Loopstand } from './loper';
import { maakVeegbesturing } from './veeg';

const OOGHOOGTE = PERRON_Y + 1.68;
const STIL: Loopinvoer = { vooruit: 0, draai: 0 };

/** Lopen op ooghoogte: veeg omhoog of omlaag en houd vast om te lopen, veeg opzij om te draaien. */
export function maakWandelaar(canvas: HTMLCanvasElement, { camera, bediening, vraagBeeld }: Toneel, buiten: Loopgebied) {
  let gebied = buiten;
  let stand: Loopstand | null = null;
  let invoer = STIL;
  let vorige = 0;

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

  const veeg = maakVeegbesturing(canvas, {
    actief: () => stand !== null,
    bijTempo: (vooruit) => stuur({ vooruit, draai: 0 }),
    bijDraai(hoek) {
      if (stand) stand = { ...stand, hoek: stand.hoek + hoek };
      vraagBeeld();
    },
  });

  return {
    /** Begin met lopen op deze plek, of stop met null. */
    zet(nieuw: Loopstand | null, waar: Loopgebied = buiten) {
      gebied = waar;
      stand = nieuw;
      veeg.laatLos();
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
    opruimen: veeg.opruimen,
  };
}
