import type * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import { maakBuitengrond } from '../../omgeving/straat';
import type { Punt } from '../../spoor/spoorpad';
import { STRAAL_M } from '../../spoor/wereld';
import type { Stationsplek } from './aarde';
import { vlakMetGaten, type Grondlaag } from './grondlaag';

/** Komt de luchtfoto niet, dan toch straten, alleen zonder hun eigen tint. */
const WACHT_OP_FOTO_MS = 12_000;

/** De foto onder de straten is een heel vlak; zonder openingen ligt die als een deksel op de trappen naar beneden. */
function maakOpen(groep: THREE.Group, openingen: Punt[][]) {
  const [onder] = groep.children as THREE.Mesh[];
  if (!onder) return;
  onder.geometry.dispose();
  onder.geometry = vlakMetGaten(STRAAL_M, openingen);
}

type Buitengrond = ReturnType<typeof maakBuitengrond>;

/** Legt echte straten over de luchtfoto van een station, ook als je later terugkomt. Ze verdwijnen samen met hun grond. */
export function maakStratenlegger(vraagBeeld: () => void) {
  let kaart: Grond | null = null;
  let ik: Punt = [0, 0];
  const liggend = new WeakMap<Grondlaag, { straat: Buitengrond | null }>();

  function leg(grond: Grondlaag, { gaten, vervangt }: Stationsplek) {
    const { dichtbij, midden, groep } = grond;
    if (!kaart || !dichtbij || liggend.has(grond)) return;
    const stukken = [...kaart.wegdelen, ...kaart.terrein];
    const laag: { straat: Buitengrond | null } = { straat: null };
    liggend.set(grond, laag);
    const openingen = [...gaten, ...vervangt];
    void Promise.race([dichtbij.fotoKlaar, new Promise((los) => setTimeout(los, WACHT_OP_FOTO_MS))]).then(() => {
      if (grond.weg()) return;
      const straat = maakBuitengrond({ grond: dichtbij, midden, openingen, vraagBeeld, begin: ik, kaart: stukken });
      maakOpen(straat.groep, openingen);
      groep.add(straat.groep);
      grond.bijOpruimen(straat.opruimen);
      laag.straat = straat;
    });
  }

  return {
    zetKaart: (nieuw: Grond) => void (kaart = nieuw),
    leg,
    /** Legt ze meteen mee als deze laag bij een station hoort. */
    metStraten<L extends { grond: Grondlaag }>(laag: L, plek: Coordinaat | Stationsplek): L {
      if ('midden' in plek) leg(laag.grond, plek);
      return laag;
    },
    volg(grond: Grondlaag, plek: Punt) {
      ik = plek;
      liggend.get(grond)?.straat?.volg(plek);
    },
  };
}
