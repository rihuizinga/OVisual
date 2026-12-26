import * as THREE from 'three';
import type { Hindernis, Plaats } from './typen';
import { ligtIn } from '../spoor/wereld';
import { cameraAfstand, EIGEN_OGEN_M, kijkhoek } from './zoom';

const HOOFD_M = 1.62;
const VOETSTAP_M = 0.25;
const MARGE_M = 0.3;
const RUIMTE_BOVEN_GROND_M = 0.35;

export interface Kijkrichting {
  /** Waar de camera heen kijkt; 0 is noord. */
  hoek: number;
  /** Omlaag is positief. */
  helling: number;
}

/** Waar de camera niet mag komen. */
export interface Omgeving {
  dicht: readonly Hindernis[];
  /** Laagste en hoogste punt op deze plek, bijvoorbeeld vloer en plafond. */
  hoogtes: (plek: Plaats) => [laag: number, hoog: number];
}

const inHindernis = (x: number, y: number, z: number, { vlak, van, tot }: Hindernis) => y > van && y < tot && ligtIn([x, z], vlak);

/** Loopt van het hoofd naar de camera en stopt voor de eerste muur, trein of het plafond. */
export function vrijeAfstand(hoofd: Plaats, richting: Plaats, gewenst: number, { dicht, hoogtes }: Omgeving): number {
  for (let ver = VOETSTAP_M; ver < gewenst + MARGE_M; ver += VOETSTAP_M) {
    const [x, y, z] = [hoofd.x + richting.x * ver, hoofd.y + richting.y * ver, hoofd.z + richting.z * ver];
    const [laag, hoog] = hoogtes({ x, y, z });
    const vast = y < laag + RUIMTE_BOVEN_GROND_M || y > hoog - MARGE_M || dicht.some((deel) => inHindernis(x, y, z, deel));
    if (vast) return Math.max(0, ver - VOETSTAP_M - MARGE_M);
  }
  return gewenst;
}

/** Camera die soepel achter je aan komt en dichterbij kruipt als er iets in de weg staat. */
export function maakVolgcamera(camera: THREE.PerspectiveCamera) {
  const hoofd = new THREE.Vector3();
  const richting = new THREE.Vector3();
  let afstand = 0;
  let eerste = true;

  return {
    /** Spring meteen naar de nieuwe plek, bijvoorbeeld na het laden. */
    las: () => void (eerste = true),
    /** Zit de camera zo dichtbij dat je eigen personage in de weg staat? */
    doorEigenOgen: () => afstand < 0.75,
    ververs(sec: number, ik: Plaats, zoom: number, kijk: Kijkrichting, omgeving: Omgeving, ooghoogte = HOOFD_M) {
      const doel = { x: ik.x, y: ik.y + ooghoogte, z: ik.z };
      // Hoogte volgt trager dan de plek: zo stuitert het beeld niet op een trap.
      const mee = eerste ? 1 : 1 - Math.exp(-sec * 14);
      hoofd.set(doel.x, eerste ? doel.y : hoofd.y + (doel.y - hoofd.y) * mee, doel.z);
      const helling = kijkhoek(zoom, kijk.helling);
      richting.set(-Math.sin(kijk.hoek) * Math.cos(helling), Math.sin(helling), Math.cos(kijk.hoek) * Math.cos(helling));
      const gewenst = zoom < EIGEN_OGEN_M ? 0 : cameraAfstand(zoom);
      const vrij = vrijeAfstand(hoofd, richting, gewenst, omgeving);
      // Naar voren gaat direct, anders zie je even door de muur.
      afstand = eerste || vrij < afstand ? vrij : afstand + (vrij - afstand) * (1 - Math.exp(-sec * 5));
      camera.position.copy(hoofd).addScaledVector(richting, afstand);
      camera.rotation.set(-helling, -kijk.hoek, 0, 'YXZ');
      eerste = false;
    },
  };
}
