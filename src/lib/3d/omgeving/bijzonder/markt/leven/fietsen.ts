import * as THREE from 'three';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakFietsmateriaal } from '../../../../fiets/vorm/materiaal';
import { FIETSSOORTEN } from '../../../../fiets/vorm/soorten';
import { vormVeraf } from '../../../../fiets/vorm/veraf';
import { maakStandplaats, MIDDEN_MARKT, type Werkstuk } from '../neerzetten';
import * as stadhuis from '../stadhuis/maten';
import { naarGastheer } from '../vorm/stap';

const DICHTBIJ_M = 90;
const WEG_M = 120;
/** Lantaarns op en om het plein, gemeten in de BGT, in meters vanaf het midden. Dat er fietsen tegenaan staan is geschat. */
export const LANTAARNS = [[8.8, 5.8], [-24.1, 26.2], [39.9, -13.8], [23, -42.3], [-50.1, 38.1]] as const;
const LAK = FIETSSOORTEN.stadsfiets.kleuren;

/** Zo ver staat de fiets van het midden van de paal; de voet daarvan is breed. */
const NAAST_M = 0.55;

/**
 * Twee lange rijen gestalde fietsen langs de linkerkant van het stadhuis, gemeten in de luchtfoto: x en z in de meters van het
 * stadhuis. Hoeveel er staan is geschat; op de foto staat het er vol.
 */
export const FIETSVAKKEN = [[-17.7, -13.8, -22.6, -1.6]] as const;
const PER_FIETS_M = 0.55;

export interface Fietsplek {
  x: number;
  z: number;
  draai: number;
  lak: string;
  /** Staat scheef tegen een paal, in plaats van op zijn standaard. */
  leunt?: boolean;
}

/** De rijen langs het stadhuis, met hier en daar een lege plek. */
export function zetStalling(zaad = 31): Fietsplek[] {
  const toeval = maakToeval(zaad);
  const naar = naarGastheer(stadhuis, MIDDEN_MARKT);
  const draai = Math.PI - THREE.MathUtils.degToRad(stadhuis.KIJKT_NAAR);
  return FIETSVAKKEN.flatMap(([x0, x1, z0, z1]) => [0.25, 0.75].flatMap((deel) => {
    const aantal = Math.floor((z1 - z0) / PER_FIETS_M);
    return Array.from({ length: aantal }, (_, i): Fietsplek | null => {
      const [weg, schuif, scheef, keer] = [toeval() < 0.14, toeval() - 0.5, toeval() - 0.5, toeval() < 0.3];
      const lak = LAK[Math.floor(toeval() * LAK.length)]!;
      const plek = new THREE.Vector3(x0 + (x1 - x0) * deel + schuif * 0.12, 0, z0 + (i + 0.5) * PER_FIETS_M).applyMatrix4(naar);
      return weg ? null : { x: plek.x, z: plek.z, draai: draai + Math.PI / 2 + scheef * 0.16 + (keer ? Math.PI : 0), lak };
    }).filter((fiets) => fiets !== null);
  }));
}

/** Aan elke kant van een lantaarn een fiets, behalve waar het toeval er een weghaalt. */
export function zetFietsen(zaad = 15): Fietsplek[] {
  const toeval = maakToeval(zaad);
  return LANTAARNS.flatMap(([x, z]) => {
    const draai = toeval() * Math.PI;
    return [-1, 1].flatMap((kant): Fietsplek[] => {
      const [weg, lak] = [toeval() < 0.25, LAK[Math.floor(toeval() * LAK.length)]!];
      const [naast, vooruit] = [Math.cos(draai) * NAAST_M * kant, Math.sin(draai) * NAAST_M * kant];
      return weg ? [] : [{ x: x + naast, z: z - vooruit, draai: draai + (kant > 0 ? Math.PI : 0), lak, leunt: true }];
    });
  });
}

/** Fietsen tegen de lantaarns en in de rijen bij het stadhuis, samen één tekenopdracht. */
export function maakMarktfietsen(): Werkstuk {
  const { groep, zet, ver, voegToe } = maakStandplaats(MIDDEN_MARKT);
  const { materiaal } = maakFietsmateriaal();
  let rij: THREE.InstancedMesh | null = null;
  function bouw() {
    const plekken = [...zetFietsen(), ...zetStalling()];
    const fietsen = new THREE.InstancedMesh(vormVeraf('stadsfiets', 1), materiaal, plekken.length);
    const [leun, kleur] = [new THREE.Matrix4(), new THREE.Color()];
    plekken.forEach(({ x, z, draai, lak, leunt }, i) => {
      // Door de halve slag van de rechterfiets staat de paal altijd aan zijn rechterkant.
      const stand = new THREE.Matrix4().makeRotationY(draai).setPosition(x, 0, z).multiply(leun.makeRotationZ(leunt ? -0.13 : 0.06));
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
