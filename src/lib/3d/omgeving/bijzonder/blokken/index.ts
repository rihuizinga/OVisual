import * as THREE from 'three';
import type { Gevelstand } from '../../pand/materiaal';
import { maakNagebouwd } from '../nagebouwd';
import { bouwBlokken, bouwNaamborden } from './bouw';
import { maakGevelmateriaal, maakNaammateriaal, NAAMVERHOUDING } from './materiaal';
import { HOEK } from './maten';

/** Het hotel en het grote kantoor ten oosten en zuiden van het busplein in Delft. Samen twee tekenopdrachten. */
export const maakBlokken = (stand: Gevelstand) => maakNagebouwd(HOEK, () => {
  const [gevel, naam] = [maakGevelmateriaal(stand), maakNaammateriaal()];
  const gebouw = new THREE.Mesh(bouwBlokken(), gevel);
  gebouw.castShadow = gebouw.receiveShadow = true;
  return {
    vorm: new THREE.Group().add(gebouw, new THREE.Mesh(bouwNaamborden(NAAMVERHOUDING), naam)),
    opruimen() {
      gevel.dispose();
      naam.map?.dispose();
      naam.dispose();
    },
  };
});
