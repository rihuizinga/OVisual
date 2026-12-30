import * as THREE from 'three';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { maakMetselaar } from '../vorm/metselaar';
import { bouwInfobord } from './bord';
import { INFOBORDEN } from './lijst';
import { maakPaneel } from './paneel';

type Paneel = ReturnType<typeof maakPaneel>;

/** Van verder weg is een bordje kleiner dan een paar punten. Weghalen doen we iets later, zodat het niet knippert. */
const [DICHTBIJ_M, WEG_M] = [60, 75];
/** Van zo dichtbij staan er letters op in plaats van streepjes. */
const [LEESBAAR_M, NIET_MEER_M] = [14, 18];

/** Zet elk infobord neer zodra je in de buurt komt. */
export function maakInfoborden(materiaal: THREE.Material): Werkstuk {
  const groep = new THREE.Group();
  const borden = INFOBORDEN.map((bord) => ({
    ...maakStandplaats(bord), kop: bord.kop, tekst: bord.tekst, vorm: null as THREE.Mesh | null, paneel: null as Paneel | null,
  }));
  for (const bord of borden) groep.add(bord.groep);
  const ruimOp = (bord: (typeof borden)[number]) => {
    bord.vorm?.removeFromParent();
    bord.vorm?.geometry.dispose();
    bord.paneel?.opruimen();
    bord.vorm = bord.paneel = null;
  };
  return {
    groep,
    zet: (midden) => borden.forEach((bord) => bord.zet(midden)),
    ververs(camera) {
      for (const bord of borden) {
        const ver = bord.ver(camera);
        if (ver > WEG_M) ruimOp(bord);
        if (ver > NIET_MEER_M) {
          bord.paneel?.opruimen();
          bord.paneel = null;
        } else if (!bord.paneel && ver < LEESBAAR_M) {
          bord.paneel = maakPaneel(bord);
          bord.voegToe(bord.paneel.mesh);
        }
        if (bord.vorm || ver > DICHTBIJ_M) continue;
        const m = maakMetselaar();
        bouwInfobord(m, bord.kop);
        bord.vorm = bord.voegToe(new THREE.Mesh(m.klaar(), materiaal));
      }
      return false;
    },
    opruimen() {
      borden.forEach(ruimOp);
      groep.removeFromParent();
    },
  };
}
