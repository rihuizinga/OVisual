import * as THREE from 'three';
import { doos, stang, verf, zacht, type Verf, type Vorm } from '../../station/basis/vormen';
import { BINNEN, HOOG, VLOER } from './maten';

const DASH: Verf = { kleur: '#23272b', ruw: 0.8 };
const STOEL: Verf = { kleur: '#2c3036', ruw: 0.9 };
const SCHERM: Verf = { kleur: '#3f6f9c', gloed: 0.5 };

/** De chauffeur zit links voorin, iets hoger dan de reizigers. */
export const CHAUFFEUR = { x: -0.72, z: 1.42, zit: VLOER + 0.62 } as const;
/** Het afgesloten vak van de chauffeur: hier kom je niet. */
export const CHAUFFEURSVAK = { links: -BINNEN, rechts: -0.2, van: 0.3, tot: 2.02 } as const;

export function bouwCabine(): Vorm[] {
  const { x, z, zit } = CHAUFFEUR;
  const stuur = new THREE.TorusGeometry(0.23, 0.017, 6, 20).rotateX(-0.62).translate(x, zit + 0.33, z - 0.52);
  return [
    // Dashboard over de hele breedte, met een schermpje bij het stuur.
    zacht([2.1, 0.55, 0.36], [0, VLOER + 0.1, 0.42], DASH, 0.06),
    zacht([1.0, 0.16, 0.3], [x, VLOER + 0.65, 0.5], DASH, 0.05),
    doos([0.26, 0.15, 0.01], [x, zit + 0.27, 0.7], SCHERM, { draai: [-25, 0, 0] }),
    doos([0.2, 0.14, 0.02], [x + 0.46, zit + 0.24, 0.66], SCHERM, { draai: [-20, -25, 0] }),
    verf(stuur, { kleur: '#1a1c1f', ruw: 0.6 }),
    stang([x, zit + 0.32, z - 0.52], [x, VLOER + 0.5, z - 0.75], 0.035, DASH, 8),
    // Stoel op een voet.
    doos([0.3, zit - VLOER - 0.12, 0.3], [x, VLOER, z + 0.05], DASH),
    zacht([0.48, 0.12, 0.46], [x, zit - 0.12, z], STOEL, 0.05),
    zacht([0.46, 0.68, 0.1], [x, zit + 0.38, z + 0.29], STOEL, 0.05, { draai: [10, 0, 0] }),
    zacht([0.26, 0.17, 0.08], [x, zit + 0.83, z + 0.38], STOEL, 0.04, { draai: [10, 0, 0] }),
    // Halfhoge deur en een wand achter de stoel; daarboven zit glas.
    zacht([0.04, 0.95, 1.25], [CHAUFFEURSVAK.rechts, VLOER, 1.35], { kleur: '#5a6067', ruw: 0.6 }, 0.015),
    zacht([1.0, HOOG.plafond - VLOER, 0.05], [-0.7, VLOER, CHAUFFEURSVAK.tot], { kleur: '#5a6067', ruw: 0.6 }, 0.015),
  ];
}
