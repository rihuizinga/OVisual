import * as THREE from 'three';
import * as kerk from '../kerk/maten';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { maakMetselaar } from '../vorm/metselaar';
import { bouwBladen } from './bladen';
import { maakDoek } from './doek';
import { bouwHek, bouwKast, bouwPijpen, bouwWagen } from './kast';
import { ORGEL } from './maten';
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

/** De schaduw van een armpje zie je niet; hem tekenen kost wel een opdracht. */
function zonderSchaduw(deel: THREE.Mesh) {
  deel.castShadow = false;
  return deel;
}

/** Draaiorgel De Grote Reese: een kast op een wagen, een geschilderd front en drie poppen die op de maat bewegen. */
export function maakDraaiorgel(materiaal: THREE.Material): Werkstuk {
  const { groep, zet, voegToe } = maakStandplaats(kerk);
  const punt = new THREE.Vector3();
  let bezig: (() => void)[] | null = null;
  let vast: THREE.Mesh[] = [];
  let los: THREE.Mesh[] = [];
  let doek: THREE.MeshStandardMaterial | null = null;

  const zetNeer = (vorm: THREE.BufferGeometry, stof: THREE.Material, x = 0, y = 0, z = 0) => {
    const ding = new THREE.Mesh(vorm, stof);
    ding.position.set(ORGEL.x + x, y, ORGEL.z + z);
    return voegToe(ding);
  };
  function begin(): (() => void)[] {
    const m = maakMetselaar();
    const { beeld, stappen } = maakDoek();
    doek = new THREE.MeshStandardMaterial({ map: beeld, alphaTest: 0.5, roughness: 0.55, side: THREE.DoubleSide });
    const stof = doek;
    return [
      ...stappen, ...[bouwKast, bouwPijpen, bouwWagen, bouwHek, bouwPoppen].map((bouw) => () => bouw(m)),
      () => {
        los = BEWEEGT.map(({ bouw, plek }) => {
          const deel = maakMetselaar();
          bouw(deel);
          return zonderSchaduw(zetNeer(deel.klaar(), materiaal, ...plek));
        });
        vast = [zetNeer(m.klaar(), materiaal), zetNeer(bouwBladen(), stof)];
      },
    ];
  }
  function ruimOp() {
    for (const deel of [...vast, ...los]) {
      deel.removeFromParent();
      deel.geometry.dispose();
    }
    doek?.map?.dispose();
    doek?.dispose();
    [vast, los, bezig, doek] = [[], [], null, null];
  }
  return {
    groep, zet,
    ververs(camera, tot, nu) {
      const { x, z } = punt.set(ORGEL.x, 0, ORGEL.z).applyEuler(groep.rotation).add(groep.position);
      const afstand = Math.hypot(x - camera.x, z - camera.z);
      if (afstand > WEG_M && (vast.length || bezig)) ruimOp();
      if (vast.length) {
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
