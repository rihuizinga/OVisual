import * as THREE from 'three';
import { nsLogo } from '../../merken/ns';
import { AANTAL_BOTTEN } from '../vorm/skelet';
import { AANTAL_STOFFEN } from '../vorm/stof';

/** Kolommen in het blad met vaste gegevens; de eerste zijn de kleuren per stof. */
export const BLAD = { lijf: 33, gezicht: 34, ogen: 35, wenkbrauw: 36, overig: 37, patroon: 38, breedte: 39 } as const;
/** Een getal op het blad onthoudt 24 onderdelen; de rest ligt in het tweede getal, na zoveel bits met andere gegevens. */
export const [IN_EEN, VLAGGEN] = [24, 6] as const;

/** Schrijft welke onderdelen iemand draagt. */
export function zetMasker(getallen: Float32Array, i: number, masker: number) {
  const k = (i * BLAD.breedte + BLAD.overig) * 4;
  getallen[k] = masker & (2 ** IN_EEN - 1);
  getallen[k + 1] = (getallen[k + 1]! & (2 ** VLAGGEN - 1)) + (masker >>> IN_EEN) * 2 ** VLAGGEN;
}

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

/** Boven het logo op het uniform, onder het opschrift van de politie, wit op doorzichtig; de kleuren komen uit het kleurenblad. */
export function maakMerkbeeld(): THREE.CanvasTexture {
  const doek = document.createElement('canvas');
  [doek.width, doek.height] = [256, 256];
  const ctx = doek.getContext('2d');
  if (ctx) {
    ctx.translate(20, 20);
    nsLogo('#ffffff')(ctx, 216, 88);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 62px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLITIE', 108, 174, 236);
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
