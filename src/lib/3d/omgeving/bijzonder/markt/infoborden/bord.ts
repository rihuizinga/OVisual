import * as THREE from 'three';
import { SMEEDIJZER, WIT } from '../kleuren';
import { schrijf } from '../vorm/letters';
import type { Metselaar } from '../vorm/metselaar';
import { blok, opPlek } from '../vorm/vormen';
import { BORD_HOOG, LEUNT } from './lijst';

/** Paaltje met een schuin paneel; de regels onder de kop zijn van een afstand niet te lezen, dus die tekenen we als streepjes. */
export function bouwInfobord(m: Metselaar, kop: string) {
  blok(m, [-0.04, 0, -0.04], [0.04, BORD_HOOG - 0.08, 0.04], SMEEDIJZER, null);
  m.in(new THREE.Matrix4().makeRotationX(-LEUNT).setPosition(0, BORD_HOOG, 0), () => {
    for (const draai of [0, 180]) m.in(opPlek(0, 0, 0, draai), () => {
      m.vlak([[-0.36, -0.22, 0.015], [0.36, -0.22, 0.015], [0.36, 0.22, 0.015], [-0.36, 0.22, 0.015]], SMEEDIJZER);
    });
    schrijf(m, kop, { y: 0.1, z: 0.02, hoog: kop.length > 13 ? 0.046 : 0.055, dik: 0.16 }, WIT);
    for (const [y, tot] of [[0.02, 0.3], [-0.04, 0.27], [-0.1, 0.3], [-0.16, 0.1]] as const) {
      m.vlak([[-0.3, y, 0.02], [tot, y, 0.02], [tot, y + 0.016, 0.02], [-0.3, y + 0.016, 0.02]], WIT);
    }
  });
}
