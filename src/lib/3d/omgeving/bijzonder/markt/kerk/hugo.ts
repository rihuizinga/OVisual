import * as THREE from 'three';
import { BRONS, GRANIET } from '../kleuren';
import { figuur } from '../vorm/figuur';
import type { Metselaar } from '../vorm/metselaar';
import { staaf } from '../vorm/sieraad';
import { blok, opPlek } from '../vorm/vormen';

/**
 * Standbeeld van Hugo de Groot door Frans Stracké (1886), brons op graniet. Gemeten: de plek (BGT), de trede en de totale hoogte van
 * ruim vijf meter (AHN). Geschat: hoe die hoogte over sokkel en beeld verdeeld is, en de houding.
 * De maten gelden vanaf de toren van de kerk, waar het beeld met zijn rug naartoe staat.
 */
export const HUGO = { x: -5, z: 32.6, half: 2 } as const;
const SOKKEL = 2.6;
const BEELD = 2.55;

/** Vierkant blok in het midden, `half` breed naar elke kant. */
const vierkant = (m: Metselaar, half: number, van: number, tot: number) =>
  blok(m, [-half, van, -half], [half, tot, half], GRANIET);

export function bouwHugo(m: Metselaar, fijn: boolean) {
  m.in(opPlek(HUGO.x, 0, HUGO.z), () => {
    vierkant(m, 0.7, 0, SOKKEL);
    if (!fijn) return m.in(opPlek(0, SOKKEL, 0), () => m.rond([[0.5, 0], [0.4, 1.9], [0.12, 2.1], [0.15, 2.4], [0.01, BEELD]], 6, BRONS));
    vierkant(m, HUGO.half, 0, 0.15);
    vierkant(m, 1.6, 0.15, 0.3);
    vierkant(m, 1.05, 0.3, 0.6);
    vierkant(m, 0.9, 0.6, 0.75);
    vierkant(m, 0.86, SOKKEL - 0.3, SOKKEL - 0.18);
    vierkant(m, 0.95, SOKKEL - 0.18, SOKKEL);
    m.in(opPlek(0, SOKKEL, 0), () => geleerde(m));
  });
}

/** Lange mantel, baard en kraag, met een boek in de ene hand. */
function geleerde(m: Metselaar) {
  blok(m, [-0.6, 0, -0.55], [0.6, 0.08, 0.55], BRONS);
  m.in(opPlek(0, 0.06, 0), () => figuur(m, {
    verf: BRONS,
    hoog: BEELD - 0.06,
    armen: [[[-0.33, 1.13, 0.06], [-0.16, 1.2, 0.27]], [[0.36, 1.12, 0], [0.33, 0.88, 0.2]]],
    extra() {
      // Molensteenkraag, baard en haar.
      m.rond([[0.08, 1.46], [0.17, 1.48], [0.17, 1.52], [0.08, 1.56]], 12, BRONS);
      staaf(m, [0, 1.62, 0.07], [0, 1.47, 0.12], 0.06, 0.02, BRONS);
      m.in(opPlek(0, 0, -0.045), () => m.rond([[0.1, 1.55], [0.115, 1.66], [0.095, 1.79], [0.01, 1.835]], 8, BRONS));
      // Openvallende mantel langs beide kanten.
      for (const kant of [-1, 1]) staaf(m, [kant * 0.14, 1.42, 0.13], [kant * 0.24, 0.05, 0.24], 0.05, 0.08, BRONS);
      m.in(opPlek(-0.12, 1.06, 0.29).multiply(new THREE.Matrix4().makeRotationX(0.3)), () => {
        blok(m, [-0.1, 0, -0.03], [0.1, 0.26, 0.03], BRONS);
      });
    },
  }));
}
