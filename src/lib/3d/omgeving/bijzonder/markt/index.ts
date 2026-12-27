import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Gevelstand } from '../../pand/materiaal';
import * as gevels from './gevels';
import * as kerk from './kerk';
import { maakDuiven } from './leven/duiven';
import { maakMarktfietsen } from './leven/fietsen';
import { maakMarktmateriaal } from './materiaal';
import { maakStandplaats, type Standplaats, type Werkstuk } from './neerzetten';
import { maakDraaiorgel } from './orgel';
import * as oudekerk from './oudekerk';
import * as stadhuis from './stadhuis';
import { maakTerras } from './terras';
import * as waag from './waag';
import { maakMetselaar, type Metselaar } from './vorm/metselaar';

/** Verder dan dit staat er niets: dan ligt de stad achter de horizon. */
const ZICHTBAAR_KM = 3;
/** Binnen deze afstand bouwen we de fijne versie; pas een stuk verder weg gaat hij weer weg, zodat hij niet knippert. */
const FIJN_M = 230;
const WEG_M = 290;
/** Zoveel tijd per beeld mag het bouwen kosten. */
const TIJD_MS = 3;

interface Gebouw extends Standplaats {
  STAPPEN: readonly ((m: Metselaar, fijn: boolean) => void)[];
}

/** Eén gebouw: van ver een eenvoudige vorm, van dichtbij een fijne die in stukjes ontstaat. */
function maakBouwwerk({ STAPPEN, ...plaats }: Gebouw, materiaal: THREE.Material): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(plaats);
  const zetNeer = (m: Metselaar) => voegToe(new THREE.Mesh(m.klaar(), materiaal));
  const grof = maakMetselaar();
  for (const stap of STAPPEN) stap(grof, false);
  const eenvoudig = zetNeer(grof);
  let fijn: THREE.Mesh | null = null;
  let bezig: { m: Metselaar; stap: number } | null = null;
  function ruimFijnOp() {
    fijn?.removeFromParent();
    fijn?.geometry.dispose();
    fijn = bezig = null;
    eenvoudig.visible = true;
  }
  return {
    groep, zet,
    ververs(camera, tot) {
      const afstand = ver(camera);
      if (afstand > WEG_M && (fijn || bezig)) ruimFijnOp();
      if (fijn || (afstand > FIJN_M && !bezig)) return false;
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

/** Stadhuis, Waag, beide kerken en de terrassen rond de Markt in Delft; ze bestaan alleen als je in de buurt bent. */
export function maakMarkt(stand: Gevelstand) {
  let geheel: { groep: THREE.Group; steen: ReturnType<typeof maakMarktmateriaal>; werken: Werkstuk[] } | null = null;
  function opruimen() {
    geheel?.werken.forEach((werk) => werk.opruimen());
    geheel?.steen.opruimen();
    geheel?.groep.removeFromParent();
    geheel = null;
  }
  function bouw() {
    const steen = maakMarktmateriaal(stand);
    const groep = new THREE.Group();
    const werken = [
      ...[stadhuis, kerk, gevels, waag, oudekerk].map((gebouw) => maakBouwwerk(gebouw, steen.materiaal)),
      maakTerras(steen.materiaal), maakMarktfietsen(), maakDuiven(steen.materiaal, stand.lampen),
      maakDraaiorgel(steen.materiaal),
    ];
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
      for (const werk of geheel.werken) meer = werk.ververs(camera, tot, nu) || meer;
      return meer;
    },
  };
}
export type Markt = ReturnType<typeof maakMarkt>;
