import * as THREE from 'three';
import { maakToeval } from '@/lib/rekenen/toeval';

/** Zoveel tegels passen er in het beeld, en zo groot is elke tegel in beeldpunten. */
const [BREED, HOOG, PUNTEN_B, PUNTEN_H] = [16, 16, 32, 32];
export const TEGELS_IN_BEELD = BREED;
/** Op een regel staat één rij tegels van deze breedte; op een stijl liggen tegels van deze hoogte, net zo breed als de stijl. */
export const TEGEL_M = { staand: 0.25, liggend: 0.2 } as const;

type Tint = readonly [number, number, number];
/** Grijsblauw van donker naar licht, afgesteld op kleuren die op een foto bij daglicht gemeten zijn. Buren verschillen maar weinig. */
const TINTEN: readonly (readonly [Tint, number])[] = [
  [[93, 127, 157], 0.1], [[99, 136, 167], 0.25], [[103, 141, 172], 0.33], [[108, 146, 176], 0.22], [[114, 151, 180], 0.1],
];
const VOEG: Tint = [84, 104, 122];

function kiesTint(worp: number): Tint {
  let rest = worp;
  for (const [tint, deel] of TINTEN) if ((rest -= deel) < 0) return tint;
  return TINTEN[2]![0];
}

/** Geglazuurde tegels, elk met een eigen blauw. In alfa staat de glans: glazuur spiegelt, een voeg niet. */
export function maakTegelbeeld(): THREE.DataTexture {
  const toeval = maakToeval(1653);
  const [b, h] = [BREED * PUNTEN_B, HOOG * PUNTEN_H];
  const punten = new Uint8Array(b * h * 4);
  for (let rij = 0; rij < HOOG; rij++) {
    for (let kolom = 0; kolom < BREED; kolom++) {
      const tint = kiesTint(toeval());
      const sterkte = 0.98 + toeval() * 0.04;
      for (let y = 0; y < PUNTEN_H; y++) {
        for (let x = 0; x < PUNTEN_B; x++) {
          const voeg = x === 0 || y === 0;
          // Glazuur loopt naar de rand toe iets lichter uit.
          const rand = x === 1 || y === 1 || x === PUNTEN_B - 1 || y === PUNTEN_H - 1 ? 1.05 : 1;
          const i = ((rij * PUNTEN_H + y) * b + kolom * PUNTEN_B + x) * 4;
          for (let k = 0; k < 3; k++) punten[i + k] = Math.min(255, voeg ? VOEG[k]! : tint[k]! * sterkte * rand);
          punten[i + 3] = voeg ? 20 : 220 + toeval() * 35;
        }
      }
    }
  }
  const beeld = new THREE.DataTexture(punten, b, h, THREE.RGBAFormat);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.wrapS = beeld.wrapT = THREE.RepeatWrapping;
  beeld.magFilter = THREE.LinearFilter;
  beeld.minFilter = THREE.LinearMipmapLinearFilter;
  beeld.generateMipmaps = true;
  beeld.anisotropy = 4;
  beeld.needsUpdate = true;
  return beeld;
}
