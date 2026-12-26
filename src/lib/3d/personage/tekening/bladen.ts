import * as THREE from 'three';
import { nsLogo } from '../../merken/ns';
import { AANTAL_BOTTEN } from '../vorm/skelet';
import { AANTAL_STOFFEN } from '../vorm/stof';

/** Kolommen in het blad met vaste gegevens; de eerste zijn de kleuren per stof. */
export const BLAD = { lijf: 29, gezicht: 30, ogen: 31, wenkbrauw: 32, overig: 33, patroon: 34, breedte: 35 } as const;
/** Kolommen in het blad dat elk beeld verandert: drie per bot, dan gezicht en houding. */
export const BOTBLAD = {
  mimiek: AANTAL_BOTTEN * 3,
  doen: AANTAL_BOTTEN * 3 + 1,
  blaas: AANTAL_BOTTEN * 3 + 2,
  vingersL: AANTAL_BOTTEN * 3 + 3,
  vingersR: AANTAL_BOTTEN * 3 + 4,
  /** Hoe zichtbaar iemand is: 0 is weg, 1 is gewoon. */
  zicht: AANTAL_BOTTEN * 3 + 5,
  breedte: AANTAL_BOTTEN * 3 + 6,
} as const;

if (AANTAL_STOFFEN > BLAD.lijf) throw new Error('Te veel stoffen voor het kleurenblad.');

/** Het logo op het uniform, wit op doorzichtig; de kleuren komen uit het kleurenblad. */
export function maakMerkbeeld(): THREE.CanvasTexture {
  const doek = document.createElement('canvas');
  [doek.width, doek.height] = [256, 128];
  const ctx = doek.getContext('2d');
  if (ctx) {
    ctx.translate(20, 20);
    nsLogo('#ffffff')(ctx, 216, 88);
  }
  const beeld = new THREE.CanvasTexture(doek);
  beeld.anisotropy = 8;
  return beeld;
}

/** Eén rij per persoon, één kolom per viertal getallen. */
export function maakBlad(breedte: number, mensen: number) {
  const getallen = new Float32Array(breedte * mensen * 4);
  const beeld = new THREE.DataTexture(getallen, breedte, mensen, THREE.RGBAFormat, THREE.FloatType);
  beeld.needsUpdate = true;
  return { getallen, beeld };
}
