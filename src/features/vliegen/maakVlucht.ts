import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import type { Loopinvoer } from '@/lib/3d/lopen/loper';
import { maakVeegbesturing } from '@/lib/3d/lopen/veeg';
import { maakToneel, type Toneel } from '@/lib/3d/omgeving/toneel';
import { zonnestand } from '@/lib/tijd/zon';
import type { Coordinaat } from '@/services/ov/types';
import { maakOndergrond } from './ondergrond';
import { HOOGST_M, LAAGST_M, vlieg, type Vliegstand } from './vlieger';

const BEGINHOOGTE_M = 190;
const KIJKHOEK = -0.42;
const MELD_ELKE_M = 400;
const STIL: Loopinvoer = { vooruit: 0, draai: 0 };

/** Iets ten zuiden van het doel, zodat je er meteen naar kijkt. */
const boven = (hoogte: number): Vliegstand => ({ x: 0, z: hoogte * 2, hoek: 0, hoogte });

/** De zon staat goed voor nu, met zicht tot aan de horizon. Geeft terug hoe ver de lampen aan zijn. */
function zetLicht(toneel: Toneel, plek: Coordinaat): number {
  const sfeer = filmischeSfeer(zonnestand(Date.now(), plek), null);
  sfeer.nevel = [1200, 8000];
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  return sfeer.lampen;
}

function zetCamera({ camera, belicht }: Toneel, { x, z, hoek, hoogte }: Vliegstand) {
  camera.position.set(x, hoogte, z);
  camera.rotation.set(KIJKHOEK, -hoek, 0, 'YXZ');
  belicht(new THREE.Vector3(x + Math.sin(hoek) * hoogte, 0, z - Math.cos(hoek) * hoogte));
}

/** Waar je vloog toen het toestel het beeld afpakte. */
export interface Terugvlucht {
  plek: Coordinaat;
  hoek: number;
  hoogte: number;
}

interface Vluchtopties {
  /** Meldt af en toe waar je bent. */
  bijPlek: (plek: Coordinaat) => void;
  /** Vlieg hier verder in plaats van bij het begin. */
  terug: Terugvlucht | null;
}

/** Vrij rondvliegen boven Nederland. */
export function maakVlucht(canvas: HTMLCanvasElement, doel: Coordinaat, { bijPlek, terug }: Vluchtopties) {
  const begin = terug?.plek ?? doel;
  let stand: Vliegstand = terug ? { x: 0, z: 0, hoek: terug.hoek, hoogte: terug.hoogte } : boven(BEGINHOOGTE_M);
  let doelhoogte = stand.hoogte;
  let invoer = STIL;
  let vorige = performance.now();
  let totMelding = 0;
  const beweegt = () => invoer.vooruit !== 0 || invoer.draai !== 0 || Math.abs(doelhoogte - stand.hoogte) > 1;

  const toneel = maakToneel(canvas, { bijBeeld: () => volgendBeeld(), beweegt });
  const ondergrond = maakOndergrond(toneel, begin);
  toneel.bediening.enabled = false;

  function volgendBeeld() {
    const nu = performance.now();
    const oud = stand;
    stand = vlieg(stand, invoer, doelhoogte, Math.min(0.1, (nu - vorige) / 1000));
    vorige = nu;
    const { x, z, hoek, hoogte } = stand;
    zetCamera(toneel, stand);
    ondergrond.volg(x, z, (dx, dz) => {
      stand = { ...stand, x: stand.x + dx, z: stand.z + dz };
    });
    ondergrond.ververs();
    totMelding -= Math.hypot(x - oud.x, z - oud.z);
    if (totMelding > 0) return;
    totMelding = MELD_ELKE_M;
    bijPlek(ondergrond.plek(x + Math.sin(hoek) * hoogte * 2, z - Math.cos(hoek) * hoogte * 2));
  }

  function stuur(nieuw: Loopinvoer) {
    invoer = nieuw;
    vorige = performance.now();
    toneel.vraagBeeld();
  }

  const veeg = maakVeegbesturing(canvas, {
    actief: () => true,
    bijTempo: (vooruit) => stuur({ vooruit, draai: 0 }),
    bijDraai(hoek) {
      stand = { ...stand, hoek: stand.hoek + hoek };
      toneel.vraagBeeld();
    },
  });

  ondergrond.zetLampen(zetLicht(toneel, begin));

  return {
    stuur,
    /** Om hier straks verder te vliegen. */
    terug: (): Terugvlucht => ({ plek: ondergrond.plek(stand.x, stand.z), hoek: stand.hoek, hoogte: stand.hoogte }),
    /** Maal deze factor hoger of lager. */
    zetHoogte(factor: number) {
      doelhoogte = Math.min(HOOGST_M, Math.max(LAAGST_M, doelhoogte * factor));
      vorige = performance.now();
      toneel.vraagBeeld();
    },
    opruimen() {
      [veeg, ondergrond, toneel].forEach((deel) => deel.opruimen());
    },
  };
}
