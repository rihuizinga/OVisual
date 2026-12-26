import * as THREE from 'three';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakFietsmateriaal } from '../../../../fiets/vorm/materiaal';
import { FIETSSOORTEN } from '../../../../fiets/vorm/soorten';
import { vormVeraf } from '../../../../fiets/vorm/veraf';
import { maakStandplaats, MIDDEN_MARKT, type Werkstuk } from '../neerzetten';

const DICHTBIJ_M = 90;
const WEG_M = 120;
/** Lantaarns op en om het plein, gemeten in de BGT, in meters vanaf het midden. Dat er fietsen tegenaan staan is geschat. */
export const LANTAARNS = [[8.8, 5.8], [-24.1, 26.2], [39.9, -13.8], [23, -42.3], [-50.1, 38.1]] as const;
const LAK = FIETSSOORTEN.stadsfiets.kleuren;

/** Zo ver staat de fiets van het midden van de paal; de voet daarvan is breed. */
const NAAST_M = 0.55;

export interface Fietsplek {
  x: number;
  z: number;
  draai: number;
  lak: string;
}

/** Aan elke kant van een lantaarn een fiets, behalve waar het toeval er een weghaalt. */
export function zetFietsen(zaad = 15): Fietsplek[] {
  const toeval = maakToeval(zaad);
  return LANTAARNS.flatMap(([x, z]) => {
    const draai = toeval() * Math.PI;
    return [-1, 1].flatMap((kant): Fietsplek[] => {
      const [weg, lak] = [toeval() < 0.25, LAK[Math.floor(toeval() * LAK.length)]!];
      const [naast, vooruit] = [Math.cos(draai) * NAAST_M * kant, Math.sin(draai) * NAAST_M * kant];
      return weg ? [] : [{ x: x + naast, z: z - vooruit, draai: draai + (kant > 0 ? Math.PI : 0), lak }];
    });
  });
}

/** Fietsen tegen de lantaarns, samen één tekenopdracht. */
export function maakMarktfietsen(): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(MIDDEN_MARKT);
  const { materiaal } = maakFietsmateriaal();
  let rij: THREE.InstancedMesh | null = null;
  function bouw() {
    const plekken = zetFietsen();
    const fietsen = new THREE.InstancedMesh(vormVeraf('stadsfiets', 1), materiaal, plekken.length);
    const [leun, kleur] = [new THREE.Matrix4(), new THREE.Color()];
    plekken.forEach(({ x, z, draai, lak }, i) => {
      // Door de halve slag van de rechterfiets staat de paal altijd aan zijn rechterkant.
      const stand = new THREE.Matrix4().makeRotationY(draai).setPosition(x, 0, z).multiply(leun.makeRotationZ(-0.13));
      fietsen.setMatrixAt(i, stand);
      fietsen.setColorAt(i, kleur.set(lak));
    });
    fietsen.computeBoundingSphere();
    return fietsen;
  }
  function ruimOp() {
    rij?.removeFromParent();
    rij?.geometry.dispose();
    rij?.dispose();
    rij = null;
  }
  return {
    groep, zet,
    ververs(camera) {
      const afstand = ver(camera);
      if (afstand > WEG_M) ruimOp();
      else if (!rij && afstand < DICHTBIJ_M) rij = voegToe(bouw());
      return false;
    },
    opruimen() {
      ruimOp();
      materiaal.dispose();
      groep.removeFromParent();
    },
  };
}
