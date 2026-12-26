import * as THREE from 'three';
import type { Metselaar } from './metselaar';
import { staaf } from './sieraad';
import type { Punt2, Verf } from './typen';

type Plek = THREE.Vector3Tuple;

/** Lijf in een lang gewaad, voor iemand van 1,80 meter. */
const GEWAAD: readonly Punt2[] = [
  [0.36, 0], [0.34, 0.12], [0.27, 0.55], [0.2, 0.98], [0.18, 1.08], [0.24, 1.28], [0.21, 1.42], [0.08, 1.5], [0.06, 1.56],
];
const HOOFD: readonly Punt2[] = [[0.03, 1.53], [0.09, 1.6], [0.105, 1.69], [0.08, 1.78], [0.01, 1.82]];

export interface Figuur {
  verf: Verf;
  /** Hoogte van de voeten tot de kruin, in meters. */
  hoog: number;
  /** Elleboog en hand van de linker- en rechterarm, gezien van voren. */
  armen: readonly [readonly [Plek, Plek], readonly [Plek, Plek]];
  /** Wat iemand draagt, in de maat van een mens van 1,80 meter. */
  extra?: () => void;
}

/** Stenen of bronzen mens, van dichtbij herkenbaar aan houding en plooien. Bestaat alleen in de fijne versie. */
export function figuur(m: Metselaar, { verf, hoog, armen, extra }: Figuur) {
  const schaal = hoog / 1.8;
  m.in(new THREE.Matrix4().makeScale(schaal, schaal, schaal), () => {
    m.in(new THREE.Matrix4().makeScale(1, 1, 0.78), () => m.rond(GEWAAD, 12, verf));
    m.rond(HOOFD, 8, verf);
    // Plooien van het middel tot de zoom.
    for (const h of [-1.2, -0.7, -0.15, 0.35, 0.95]) {
      const [x, z] = [Math.sin(h), Math.cos(h) * 0.78];
      staaf(m, [x * 0.19, 1.02, z * 0.19], [x * 0.34, 0.02, z * 0.34], 0.02, 0.05, verf, 5);
    }
    armen.forEach(([elleboog, hand], i) => {
      staaf(m, [i ? 0.2 : -0.2, 1.4, 0], elleboog, 0.085, 0.065, verf);
      staaf(m, elleboog, hand, 0.065, 0.045, verf);
    });
    extra?.();
  });
}
