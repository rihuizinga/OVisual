import * as THREE from 'three';
import type { Plaats } from '../../../wereld/typen';

const KLEUR = { goed: 0x2fe07a, fout: 0xff4b3a } as const;
/** Zo lang brandt het na de piep. */
const BRANDT_S = 1.1;
/** Net boven het kaartje, waar het apparaat zit. */
const BOVEN_M = 0.075;

/** Het lampje op het apparaat: groen als het kaartje goed is, rood als dat niet zo is. */
export function maakLampje() {
  const stof = new THREE.MeshBasicMaterial({ color: KLEUR.goed, toneMapped: false });
  const beeld = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), stof);
  beeld.visible = false;
  beeld.raycast = () => {};
  let nog = 0;
  return {
    beeld,
    brand(goed: boolean) {
      stof.color.setHex(goed ? KLEUR.goed : KLEUR.fout);
      nog = BRANDT_S;
    },
    /** `bij` is het kaartje, in de wereld; `nul` het begin van de trein. */
    ververs(sec: number, bij: Plaats | undefined, nul: Plaats) {
      nog -= sec;
      if (bij) beeld.position.set(bij.x - nul.x, bij.y - nul.y + BOVEN_M, bij.z - nul.z);
      // Gaat het apparaat terug, dan hangt er geen los lampje in de lucht.
      beeld.visible = nog > 0 && bij !== undefined;
    },
    opruimen() {
      beeld.geometry.dispose();
      stof.dispose();
    },
  };
}
