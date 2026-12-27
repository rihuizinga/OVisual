import * as THREE from 'three';
import { SMEEDIJZER, WIT } from '../kleuren';
import { schrijf } from '../vorm/letters';
import type { Metselaar } from '../vorm/metselaar';
import { blok, opPlek } from '../vorm/vormen';
import { HUGO } from './hugo';

/** Laag bordje links voor het beeld, gezien vanaf het plein. De plek en de vorm zijn bedacht; het echte plein heeft er misschien geen. */
export const INFOBORD = { x: HUGO.x - HUGO.half - 0.7, z: HUGO.z + HUGO.half + 0.3, hoog: 1 } as const;
/** Wat je leest. Hij ontsnapte in een boekenkist, het bekendste verhaal over hem. */
export const INFOTEKST =
  'Hugo de Groot, rechtsgeleerde. Geboren in Delft in 1583. Hij ontsnapte in een boekenkist uit Slot Loevestein.';

/** Paaltje met een schuin paneel; de regels eronder zijn van een afstand niet te lezen, dus die tekenen we als streepjes. */
export function bouwInfobord(m: Metselaar, fijn: boolean) {
  if (!fijn) return;
  m.in(opPlek(INFOBORD.x, 0, INFOBORD.z), () => {
    blok(m, [-0.04, 0, -0.04], [0.04, INFOBORD.hoog - 0.08, 0.04], SMEEDIJZER, null);
    m.in(new THREE.Matrix4().makeRotationX(-0.9).setPosition(0, INFOBORD.hoog, 0), () => {
      for (const draai of [0, 180]) m.in(opPlek(0, 0, 0, draai), () => {
        m.vlak([[-0.36, -0.22, 0.015], [0.36, -0.22, 0.015], [0.36, 0.22, 0.015], [-0.36, 0.22, 0.015]], SMEEDIJZER);
      });
      m.laag('klein', () => {
        schrijf(m, 'HUGO DE GROOT', { y: 0.1, z: 0.02, hoog: 0.055, dik: 0.16 }, WIT);
        for (const [y, tot] of [[0.02, 0.3], [-0.04, 0.27], [-0.1, 0.3], [-0.16, 0.1]] as const) {
          m.vlak([[-0.3, y, 0.02], [tot, y, 0.02], [tot, y + 0.016, 0.02], [-0.3, y + 0.016, 0.02]], WIT);
        }
      });
    });
  });
}
