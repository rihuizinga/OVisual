import * as THREE from 'three';
import { maakToeval } from '@/lib/rekenen/toeval';

/** Zoveel tegels passen er in het beeld, en zo groot is elke tegel in beeldpunten. */
const [BREED, HOOG, PUNTEN_B, PUNTEN_H] = [32, 16, 16, 32];
/** Maat van een staande tegel in meters, geschat. Het beeld bedekt dus 4,8 bij 4,8 meter. */
export const TEGEL_M: readonly [number, number] = [0.15, 0.3];
export const BEELD_M = BREED * TEGEL_M[0];

type Tint = readonly [number, number, number];
/** Van donker naar licht blauw, zoals op de foto van de eigenaar beschreven; gewone schermkleuren, geschat. */
const TINTEN: readonly (readonly [Tint, number])[] = [
  [[34, 74, 140], 0.13], [[40, 98, 178], 0.27], [[56, 118, 196], 0.29], [[88, 146, 212], 0.17],
  [[130, 178, 224], 0.1], [[176, 206, 234], 0.04],
];
const VOEG: Tint = [70, 92, 134];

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
      const sterkte = 0.88 + toeval() * 0.24;
      for (let y = 0; y < PUNTEN_H; y++) {
        for (let x = 0; x < PUNTEN_B; x++) {
          const voeg = x === 0 || y === 0;
          // Glazuur loopt naar de rand toe iets lichter uit.
          const rand = x === 1 || y === 1 || x === PUNTEN_B - 1 || y === PUNTEN_H - 1 ? 1.1 : 1;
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
