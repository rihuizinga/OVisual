import * as THREE from 'three';
import * as kerk from '../kerk/maten';
import { ORGELROOM } from '../kleuren';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { maakMetselaar } from '../vorm/metselaar';
import type { Gebouw, Stap } from '../vorm/stap';
import { blok, opPlek } from '../vorm/vormen';
import { bouwBladen } from './bladen';
import { maakDoek } from './doek';
import { bouwHek, bouwKast, bouwPijpen, bouwVeraf, bouwWagen } from './kast';
import { KAST, ORGEL } from './maten';
import { BEWEEGT, bouwPoppen } from './poppen';
import { orgelNu } from './stand';

const DICHTBIJ_M = 150;
const WEG_M = 180;
/** Verder weg zie je de armen van de poppen niet meer bewegen. */
const POPPEN_M = 30;

/** Zet elk los deel in de houding die bij deze tel hoort. */
function beweeg(los: readonly THREE.Mesh[], nu: number, dichtbij: boolean) {
  const stand = orgelNu(nu);
  los.forEach((deel, i) => {
    deel.visible = dichtbij;
    if (!dichtbij) return;
    const { draai, beweeg: hoe } = BEWEEGT[i]!;
    const { x, y } = hoe(stand);
    deel.rotation.set(x, (draai * Math.PI) / 180 + y, 0, 'YXZ');
    deel.updateMatrix();
    deel.updateMatrixWorld(true);
  });
}

const LAAG = ['groot', 'klein', 'klein', 'klein', 'klein', 'ver'] as const;

/** Alles wat stilstaat; dat wordt één vorm met de kerk erachter. Van ver is het een blok op de goede plek. */
export const orgelkast: Gebouw = {
  PLEK: kerk.PLEK, KIJKT_NAAR: kerk.KIJKT_NAAR,
  STAPPEN: [bouwKast, bouwPijpen, bouwWagen, bouwHek, bouwPoppen, bouwVeraf].map((bouw, i): Stap => (m, fijn) => {
    if (fijn) m.in(opPlek(ORGEL.x, 0, ORGEL.z), () => m.laag(LAAG[i]!, () => bouw(m)));
    else if (i === 0) m.in(opPlek(ORGEL.x, 0, ORGEL.z), () => blok(m, [-KAST.half, 0, KAST.achter], [KAST.half, 3, KAST.voor], ORGELROOM));
  }),
};

/** De kast geeft al schaduw; die van een geschilderd blad of een armpje zie je niet, en tekenen kost wel een opdracht. */
function zonderSchaduw(deel: THREE.Mesh) {
  deel.castShadow = false;
  return deel;
}

/** Wat er van De Grote Reese beweegt of geschilderd is: het front, en de armen van de poppen op de maat van de muziek. */
export function maakDraaiorgel(materiaal: THREE.Material): Werkstuk {
  const { groep, zet, voegToe } = maakStandplaats(kerk);
  const punt = new THREE.Vector3();
  let bezig: (() => void)[] | null = null;
  let vast: THREE.Mesh | null = null;
  let los: THREE.Mesh[] = [];
  let doek: THREE.MeshStandardMaterial | null = null;

  const zetNeer = (vorm: THREE.BufferGeometry, stof: THREE.Material, x = 0, y = 0, z = 0) => {
    const ding = new THREE.Mesh(vorm, stof);
    ding.position.set(ORGEL.x + x, y, ORGEL.z + z);
    return voegToe(ding);
  };
  function begin(): (() => void)[] {
    const { beeld, stappen } = maakDoek();
    doek = new THREE.MeshStandardMaterial({ map: beeld, alphaTest: 0.5, roughness: 0.55, side: THREE.DoubleSide });
    const stof = doek;
    return [
      ...stappen,
      () => {
        los = BEWEEGT.map(({ bouw, plek }) => {
          const deel = maakMetselaar();
          bouw(deel);
          return zonderSchaduw(zetNeer(deel.klaar(), materiaal, ...plek));
        });
        vast = zonderSchaduw(zetNeer(bouwBladen(), stof));
      },
    ];
  }
  function ruimOp() {
    for (const deel of [...los, ...(vast ? [vast] : [])]) {
      deel.removeFromParent();
      deel.geometry.dispose();
    }
    doek?.map?.dispose();
    doek?.dispose();
    [vast, los, bezig, doek] = [null, [], null, null];
  }
  return {
    groep, zet,
    ververs(camera, tot, nu) {
      const { x, z } = punt.set(ORGEL.x, 0, ORGEL.z).applyEuler(groep.rotation).add(groep.position);
      const afstand = Math.hypot(x - camera.x, z - camera.z);
      if (afstand > WEG_M && (vast || bezig)) ruimOp();
      if (vast) {
        beweeg(los, nu, afstand < POPPEN_M);
        return false;
      }
      if (!bezig && afstand > DICHTBIJ_M) return false;
      bezig ??= begin();
      while (bezig.length && performance.now() < tot) bezig.shift()!();
      if (bezig.length === 0) bezig = null;
      return true;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}
