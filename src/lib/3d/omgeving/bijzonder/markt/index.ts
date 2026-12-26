import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import { maakProjectie } from '../../../spoor/wereld';
import type { Gevelstand } from '../../pand/materiaal';
import * as kerk from './kerk';
import { maakMarktmateriaal } from './materiaal';
import * as stadhuis from './stadhuis';
import { maakMetselaar, type Metselaar } from './vorm/metselaar';

/** Verder dan dit staat er niets: dan ligt de stad achter de horizon. */
const ZICHTBAAR_KM = 3;
/** Binnen deze afstand bouwen we de fijne versie; pas een stuk verder weg gaat hij weer weg, zodat hij niet knippert. */
const FIJN_M = 230;
const WEG_M = 290;
/** Zoveel tijd per beeld mag het bouwen kosten. */
const TIJD_MS = 3;

interface Gebouw {
  PLEK: Coordinaat;
  KIJKT_NAAR: number;
  STAPPEN: readonly ((m: Metselaar, fijn: boolean) => void)[];
}

/** Eén gebouw: van ver een eenvoudige vorm, van dichtbij een fijne die in stukjes ontstaat. */
function maakBouwwerk({ PLEK, KIJKT_NAAR, STAPPEN }: Gebouw, materiaal: THREE.Material) {
  const groep = new THREE.Group();
  const ver = maakMetselaar();
  for (const stap of STAPPEN) stap(ver, false);
  const eenvoudig = zetNeer(ver);
  let fijn: THREE.Mesh | null = null;
  let bezig: { m: Metselaar; stap: number } | null = null;
  function zetNeer(m: Metselaar) {
    const vorm = new THREE.Mesh(m.klaar(), materiaal);
    vorm.castShadow = vorm.receiveShadow = true;
    groep.add(vorm);
    // De tegelbibliotheek geeft een nieuwe plek niet vanzelf door aan wat er later bij komt.
    vorm.updateWorldMatrix(true, false);
    return vorm;
  }
  function ruimFijnOp() {
    fijn?.removeFromParent();
    fijn?.geometry.dispose();
    fijn = bezig = null;
    eenvoudig.visible = true;
  }
  groep.rotation.y = Math.PI - THREE.MathUtils.degToRad(KIJKT_NAAR);
  return {
    groep,
    zet(midden: Coordinaat) {
      const [x, z] = maakProjectie(midden)([PLEK.lat, PLEK.lng]);
      groep.position.set(x, 0, z);
    },
    /** Geeft terug of er nog iets te bouwen is. */
    ververs({ x, z }: { x: number; z: number }, tot: number): boolean {
      const ver = Math.hypot(groep.position.x - x, groep.position.z - z);
      if (ver > WEG_M && (fijn || bezig)) ruimFijnOp();
      if (fijn || (ver > FIJN_M && !bezig)) return false;
      bezig ??= { m: maakMetselaar(), stap: 0 };
      while (bezig.stap < STAPPEN.length && performance.now() < tot) STAPPEN[bezig.stap++]!(bezig.m, true);
      if (bezig.stap < STAPPEN.length || performance.now() >= tot) return true;
      fijn = zetNeer(bezig.m);
      eenvoudig.visible = false;
      bezig = null;
      return true;
    },
    opruimen() {
      ruimFijnOp();
      eenvoudig.geometry.dispose();
      groep.removeFromParent();
    },
  };
}

/** Stadhuis en Nieuwe Kerk op de Markt in Delft; ze bestaan alleen als je in de buurt bent. */
export function maakMarkt(stand: Gevelstand) {
  let geheel: { groep: THREE.Group; steen: ReturnType<typeof maakMarktmateriaal>; werken: ReturnType<typeof maakBouwwerk>[] } | null = null;
  function opruimen() {
    geheel?.werken.forEach((werk) => werk.opruimen());
    geheel?.steen.opruimen();
    geheel?.groep.removeFromParent();
    geheel = null;
  }
  function bouw() {
    const steen = maakMarktmateriaal(stand);
    const groep = new THREE.Group();
    const werken = [stadhuis, kerk].map((gebouw) => maakBouwwerk(gebouw, steen.materiaal));
    for (const werk of werken) groep.add(werk.groep);
    return { groep, steen, werken };
  }
  return {
    opruimen,
    /** Zet alles op zijn plek rond dit middelpunt. Null als het te ver weg is. */
    verplaats(midden: Coordinaat): THREE.Object3D | null {
      if (afstandKm(kerk.PLEK, midden) > ZICHTBAAR_KM) {
        opruimen();
        return null;
      }
      geheel ??= bouw();
      for (const werk of geheel.werken) werk.zet(midden);
      return geheel.groep;
    },
    /** Voor elk beeld: zet de klokken gelijk en bouwt een stukje verder. Geeft terug of er nog een beeld nodig is. */
    ververs(camera: { x: number; z: number }, nu = Date.now()): boolean {
      if (!geheel) return false;
      geheel.steen.zetTijd(nu);
      const tot = performance.now() + TIJD_MS;
      let meer = false;
      for (const werk of geheel.werken) meer = werk.ververs(camera, tot) || meer;
      return meer;
    },
  };
}
export type Markt = ReturnType<typeof maakMarkt>;
