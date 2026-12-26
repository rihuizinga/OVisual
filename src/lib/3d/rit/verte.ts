import * as THREE from 'three';
import { laadGebouwen, type Gebouwen } from '../omgeving/gebouwen';
import { bouwGrondfoto } from '../omgeving/grondfoto';
import type { Toneel } from '../omgeving/toneel';
import { maakProjectie } from '../spoor/wereld';
import type { Coordinaat } from '@/services/ov/types';
import type { Baan, Stuk } from './baan';

const STRAAL_M = 1500;
const VRIJ_M = 28;
const HOOGTE_M = -0.4;
const VERSCHUIF_NA_M = 600;
const VERSCHUIF_VOORUIT_M = 500;
/** Verder dan dit is het spoor onder de trein niet meer bekend. */
const BEKEND_M = 2000;

interface Anker {
  langs: number;
  midden: Coordinaat;
}

/** Waar het landschap in komt; `scene` mag ook een groep zijn die zelf beweegt. */
export type Landschapsdoek = Pick<Toneel, 'camera' | 'renderer' | 'vraagBeeld'> & { scene: THREE.Object3D };

export interface Verte {
  gebouwen: Gebouwen;
  midden: () => Coordinaat;
  stuk: () => Stuk;
  /** Schuift het middelpunt mee als de trein er te ver vandaan is. */
  schuifMee: (langs: number) => void;
  opruimen: () => void;
}

/** Gebouwen en luchtfoto tot aan de horizon, rond een middelpunt dat met de trein mee opschuift. */
export function maakVerte(toneel: Landschapsdoek, baan: Baan, begin: number, bijVerschuiving: (verschil: THREE.Vector3) => void): Verte {
  const { scene, vraagBeeld } = toneel;
  const maakStuk = ({ langs, midden }: Anker) => baan.stuk(langs - BEKEND_M - 500, langs + BEKEND_M + 500, midden);
  let anker: Anker = { langs: begin, midden: baan.plek(begin) };
  let stuk = maakStuk(anker);
  let grond = bouwGrondfoto(anker.midden, STRAAL_M, HOOGTE_M, vraagBeeld);
  let onderweg: typeof grond | null = null;
  const gebouwen = laadGebouwen({
    midden: anker.midden, luchtfoto: grond.foto, fotomaat: STRAAL_M * 2, spoorpunten: () => stuk.punten, perrons: [], toneel, vrij: VRIJ_M,
  });
  gebouwen.toonHal(false);
  scene.add(grond.vlak, gebouwen.tegels.group);

  function verschuif(nieuw: Anker, foto: typeof grond) {
    const [x, z] = maakProjectie(nieuw.midden)([anker.midden.lat, anker.midden.lng]);
    anker = nieuw;
    stuk = maakStuk(anker);
    grond.vlak.removeFromParent();
    grond.foto.dispose();
    grond = foto;
    onderweg = null;
    scene.add(grond.vlak);
    gebouwen.verplaats(anker.midden, grond.foto);
    bijVerschuiving(new THREE.Vector3(x, 0, z));
  }

  return {
    gebouwen,
    midden: () => anker.midden,
    stuk: () => stuk,
    schuifMee(langs) {
      const afstand = Math.abs(langs - anker.langs);
      const doel = Math.min(baan.lengte, langs + VERSCHUIF_VOORUIT_M);
      const tever = afstand > BEKEND_M;
      if (afstand < VERSCHUIF_NA_M || doel === anker.langs || (onderweg && !tever)) return;
      onderweg?.foto.dispose();
      const nieuw = { langs: doel, midden: baan.plek(doel) };
      const foto = bouwGrondfoto(nieuw.midden, STRAAL_M, HOOGTE_M, () => {
        vraagBeeld();
        // Eerst de nieuwe luchtfoto laden, dan pas opschuiven: zo valt er geen gat.
        if (onderweg === foto) verschuif(nieuw, foto);
      });
      onderweg = foto;
      if (tever) verschuif(nieuw, foto);
    },
    opruimen() {
      gebouwen.opruimen();
      onderweg?.foto.dispose();
      onderweg = null;
      grond.foto.dispose();
    },
  };
}
