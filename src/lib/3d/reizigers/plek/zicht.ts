import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';

/** Kan de speler deze plek nu zien, of zo meteen als hij zich omdraait? Alleen buiten beeld komt en gaat iemand. */
export type Zicht = (plek: Plaats) => boolean;

/** Een andere verdieping zie je alleen langs een trap. */
const [ZELFDE_VLOER_M, VOLGENDE_VLOER_M, LANGS_TRAP_M] = [2.6, 7.5, 24];
const VLIEGT_M = 3;
/** Zo dichtbij telt altijd als in beeld, en zo ver weg ben je niet meer dan een stipje. */
const [DICHTBIJ_M, STIPJE_M] = [16, 130];
/** Vlak bij de camera tekenen we iedereen: hun schaduw kan wel in beeld vallen. */
const NAAST_JE_M = 4;
/** Iemand is breder dan een punt, en jij kunt je intussen omdraaien. */
const RAND_M = 2.2;

/** Of een plek op een verdieping ligt die je vanaf hier kunt zien. */
export function opZelfdeLaag(ik: Plaats, plek: Plaats): boolean {
  // Vliegend zie je van bovenaf alles wat op straat of in de hal is.
  if (ik.y > VLIEGT_M) return plek.y > -1;
  const hoogte = Math.abs(ik.y - plek.y);
  if (hoogte < ZELFDE_VLOER_M) return true;
  return hoogte < VOLGENDE_VLOER_M && Math.hypot(ik.x - plek.x, ik.z - plek.z) < LANGS_TRAP_M;
}

/** Wat de camera ziet. Muren tellen niet: liever iemand te lang laten staan dan zien verdwijnen. */
export function maakZicht(ik: () => Plaats, camera?: THREE.Camera) {
  const [beeld, matrix, bol] = [new THREE.Frustum(), new THREE.Matrix4(), new THREE.Sphere(new THREE.Vector3(), RAND_M)];
  const inKader = ({ x, y, z }: Plaats) => {
    bol.center.set(x, y + 1, z);
    return !camera || beeld.intersectsSphere(bol);
  };
  const ver = (plek: Plaats) => Math.hypot(ik().x - plek.x, ik().z - plek.z);
  const ziet: Zicht = (plek) => {
    if (!opZelfdeLaag(ik(), plek)) return false;
    const afstand = ver(plek);
    return afstand < DICHTBIJ_M || (afstand < STIPJE_M && inKader(plek));
  };
  function ververs() {
    if (!camera) return;
    camera.updateMatrixWorld();
    beeld.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  }
  ververs();
  return {
    ziet,
    /** Moet deze persoon nu getekend worden? */
    teken: (plek: Plaats) => opZelfdeLaag(ik(), plek) && (ver(plek) < NAAST_JE_M || inKader(plek)),
    /** Eén keer per beeld, voordat iemand iets vraagt. */
    ververs,
  };
}
