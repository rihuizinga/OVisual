import * as THREE from 'three';
import type { Bouwsel, Stof } from '../../../fiets';
import type { Hindernis, Vloer } from '../../../wereld/typen';
import { hoogteOp, type Loop } from '../../verticaal/helling';
import { traptrede, verdeel } from '../../verticaal/trede';
import { HAL_HOOG, NOORD_Z, TRAP, TRAPVLAK, TUIN_Y } from './plan';

/** Gerekend vanaf de vloer van de hal: de straat, het dak boven de trap en de bovenkant van de muren naast de trap. */
const [STRAAT, DAK, TOP] = [-TUIN_Y, 3.75, 4.62];
const DIK = 0.15;
const LOOP: Loop = [[0, STRAAT], [TRAP.lengte, 0]];
const BOVEN_Z = NOORD_Z - TRAP.lengte;
const weg = (z: number) => z - BOVEN_Z;

export const TUINTRAP: Vloer = {
  id: 'stallingtuin-trap', soort: 'trap', vlak: TRAPVLAK,
  hoogte: (_, z) => hoogteOp(LOOP, weg(z)),
  trede: (_, z) => traptrede(LOOP, weg(z)),
};

/** Muur naast de trap: hoog onder de tuin, en buiten schuin af naar de stoep. */
function bouwMuur(b: Bouwsel, kant: -1 | 1): Hindernis {
  const portaal = NOORD_Z - TRAP.dicht;
  const profiel = [[NOORD_Z, 0], [NOORD_Z, TOP], [portaal, TOP], [BOVEN_Z, STRAAT + 0.2], [BOVEN_Z, 0]] as const;
  const vlak = new THREE.Shape(profiel.map(([z, y]) => new THREE.Vector2(-z, y)));
  const vorm = new THREE.ExtrudeGeometry(vlak, { depth: DIK, bevelEnabled: false });
  const van = TRAP.x + kant * TRAP.half + (kant < 0 ? -DIK : 0);
  b.vorm(vorm.rotateY(Math.PI / 2).translate(van, 0, 0), 'ruwbeton');
  return { vlak: [[van, BOVEN_Z], [van + DIK, BOVEN_Z], [van + DIK, NOORD_Z], [van, NOORD_Z]], van: 0, tot: TOP };
}

/** De trap van de stoep bij het oude station naar stalling 2, met een donker betonnen kader. */
export function bouwTuintrap(b: Bouwsel): Hindernis[] {
  const { aantal, diep, hoog } = verdeel(LOOP[0]!, LOOP[1]!);
  const breed = TRAP.half * 2;
  for (let i = 0; i < aantal; i++) {
    const [y, z] = [STRAAT - (i + 1) * hoog, BOVEN_Z + (i + 0.5) * diep];
    b.doos([TRAP.x, y - 0.15, -z], [breed, 0.3, diep + 0.02], 'steenbeton');
    b.doos([TRAP.x, y + 0.002, -(z + diep / 2 - 0.03)], [breed, 0.006, 0.05], 'streep');
  }
  const midden = NOORD_Z - TRAP.dicht / 2;
  const blok = (y0: number, y1: number, z: number, lang: number, stof: Stof) =>
    b.doos([TRAP.x, (y0 + y1) / 2, -z], [breed + DIK * 2, y1 - y0, lang], stof);
  blok(DAK, TOP, midden, TRAP.dicht, 'ruwbeton');
  blok(HAL_HOOG, DAK, NOORD_Z - 0.05, 0.1, 'houtwol');
  b.doos([TRAP.x, DAK - 0.03, -midden], [1.4, 0.05, 0.12], 'lamp');
  for (const kant of [-1, 1]) {
    const x = TRAP.x + kant * (TRAP.half - 0.08);
    b.buis([x, STRAAT + 0.92, -BOVEN_Z], [x, 0.92, -NOORD_Z], 0.022, 'chroom', 8);
    for (const deel of [0, 0.5, 1]) {
      const [y, z] = [STRAAT * (1 - deel), BOVEN_Z + TRAP.lengte * deel];
      b.buis([x, y, -z], [x, y + 0.92, -z], 0.018, 'chroom', 8);
    }
  }
  return [bouwMuur(b, -1), bouwMuur(b, 1)];
}
