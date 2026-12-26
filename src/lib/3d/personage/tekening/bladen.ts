import * as THREE from 'three';
import { AANTAL_BOTTEN } from '../vorm/skelet';
import { AANTAL_STOFFEN } from '../vorm/stof';

/** Kolommen in het blad met vaste gegevens; de eerste zijn de kleuren per stof. */
export const BLAD = { lijf: 26, gezicht: 27, ogen: 28, wenkbrauw: 29, overig: 30, patroon: 31, breedte: 32 } as const;
/** Kolommen in het blad dat elk beeld verandert: drie per bot, dan gezicht en houding. */
export const BOTBLAD = { mimiek: AANTAL_BOTTEN * 3, doen: AANTAL_BOTTEN * 3 + 1, breedte: AANTAL_BOTTEN * 3 + 3 } as const;

if (AANTAL_STOFFEN > BLAD.lijf) throw new Error('Te veel stoffen voor het kleurenblad.');

/** Eén rij per persoon, één kolom per viertal getallen. */
export function maakBlad(breedte: number, mensen: number) {
  const getallen = new Float32Array(breedte * mensen * 4);
  const beeld = new THREE.DataTexture(getallen, breedte, mensen, THREE.RGBAFormat, THREE.FloatType);
  beeld.needsUpdate = true;
  return { getallen, beeld };
}
