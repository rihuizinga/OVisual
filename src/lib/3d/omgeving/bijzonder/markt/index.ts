import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Gevelstand } from '../../pand/materiaal';
import { maakNaamborden } from './beestenmarkt/borden';
import { BEESTENMARKT } from './beestenmarkt/plein';
import { maakBlauwHart } from './blauwhart';
import { maakPleinboom } from './bastiaansplein/boom';
import { maakStraattekening } from './bastiaansplein/tekening';
import * as gevels from './gevels';
import * as kerk from './kerk';
import { maakHugoDichtbij } from './kerk/hugoDichtbij';
import { maakInfoborden } from './infoborden';
import { maakKramen } from './kramen';
import { isMarkt } from './kramen/maten';
import { maakDuiven } from './leven/duiven';
import { maakMarktfietsen } from './leven/fietsen';
import { maakMarktmateriaal } from './materiaal';
import type { Werkstuk } from './neerzetten';
import { maakDraaiorgel, orgelkast } from './orgel';
import * as oudekerk from './oudekerk';
import * as stadhuis from './stadhuis';
import { maakTerras } from './terras';
import * as waag from './waag';
import { maakBouwwerk } from './vorm/bouwwerk';
import { voegSamen } from './vorm/stap';

/** Verder dan dit staat er niets: dan ligt de stad achter de horizon. */
const ZICHTBAAR_KM = 3;
/** Zoveel tijd per beeld mag het bouwen kosten. */
const TIJD_MS = 3;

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
    const { materiaal, vloeiend } = steen;
    const [hugo, marktdag] = [maakHugoDichtbij(materiaal), isMarkt(Date.now())];
    const werken = [
      // Hugo voor de kerk: gaat de fijne weg, dan zet de kerk in hetzelfde beeld de gewone terug.
      hugo,
      // De huizen liggen om het hele plein heen; los ervan valt het stadhuis weg zodra je de andere kant op kijkt.
      maakBouwwerk(voegSamen(stadhuis, waag), vloeiend()), maakBouwwerk(gevels, vloeiend()),
      maakBouwwerk(voegSamen(kerk, orgelkast), vloeiend(), hugo.staatEr),
      maakBouwwerk(oudekerk, vloeiend()), maakTerras(vloeiend()), maakTerras(vloeiend(), BEESTENMARKT), maakNaamborden(),
      maakMarktfietsen(), maakDuiven(materiaal, stand.lampen),
      maakDraaiorgel(materiaal), maakKramen(vloeiend(), marktdag), maakBlauwHart(stand),
      maakInfoborden(materiaal), maakStraattekening(), maakPleinboom(vloeiend(), stand.lampen),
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
