import * as THREE from 'three';
import type { Hindernis } from '../../wereld/typen';
import { maakBouwsel, type Bouwsel } from '../vorm/bouwsel';
import { BOVEN_M, HART_M, rechthoek, type Opstelling, type Rek, type Rekplek } from './opstelling';

const UIT_M = 1.5;
const KANTEL = 0.62;
/** Van het midden van de fiets tot de rand van het rek waar de bovengoot om kantelt. */
const DRAAIPUNT_M = 0.95;

export interface Goothouding {
  x: number;
  y: number;
  z: number;
  hoek: number;
  /** Voorwiel omhoog. */
  stijging: number;
}

/** Stand van een bovenplek: eerst schuift de goot naar je toe, dan zakt het uiteinde. `uit` loopt van 0 tot 1. */
export function gootstand({ stand }: Rekplek, uit: number): Goothouding {
  const schuif = Math.min(1, uit * 1.8) * UIT_M;
  const stijging = Math.max(0, uit * 2.25 - 1.25) * KANTEL;
  // Zo ver ligt het midden van de fiets buiten de rand van het rek.
  const buiten = schuif - DRAAIPUNT_M;
  const terug = DRAAIPUNT_M + Math.cos(stijging) * buiten;
  return {
    x: stand.x, y: stand.y - Math.sin(stijging) * buiten, z: stand.z + Math.cos(stand.hoek) * terug, hoek: stand.hoek, stijging,
  };
}

const DRAAI = new THREE.Euler(0, 0, 0, 'YXZ');
const [PLEK, STAND, MAAT] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)];

export function zetMatrix(matrix: THREE.Matrix4, { x, y, z, hoek, stijging }: Goothouding): THREE.Matrix4 {
  return matrix.compose(PLEK.set(x, y, z), STAND.setFromEuler(DRAAI.set(stijging, -hoek, 0)), MAAT);
}

/** De vaste onderste goten van één rek. */
export function bouwOndergoten(b: Bouwsel, { van, voor, achter, aantal }: Rek) {
  const erin = Math.sign(achter - voor);
  for (let i = 0; i < aantal; i++) {
    const [x, y] = [van + (i + 0.5) * HART_M, i % 2 ? 0.19 : 0.02];
    b.doos([x, y, -(voor + erin * (i % 2 ? 1 : 0.92))], [0.085, 0.025, 1.76], 'staal');
  }
}

/** Staanders en liggers van één rek. */
export function bouwRek(b: Bouwsel, rek: Rek, dubbel: boolean) {
  const { van, tot, voor, achter } = rek;
  const erin = Math.sign(achter - voor);
  const lang = tot - van;
  const op = (diep: number) => -(voor + erin * diep);
  b.doos([(van + tot) / 2, 0.05, op(1.62)], [lang, 0.05, 0.05], 'staal');
  b.doos([(van + tot) / 2, 0.05, op(0.35)], [lang, 0.04, 0.05], 'staal');
  if (dubbel) {
    for (const diep of [0.12, 1.62]) b.doos([(van + tot) / 2, BOVEN_M - 0.09, op(diep)], [lang, 0.08, 0.05], 'staal');
    for (let x = van; x <= tot + 0.01; x += lang / Math.max(1, Math.round(lang / 2.4))) {
      b.doos([x, BOVEN_M / 2, op(1.62)], [0.06, BOVEN_M, 0.08], 'staal');
      b.doos([x, BOVEN_M / 2, op(0.12)], [0.05, BOVEN_M, 0.05], 'staal');
      b.doos([x, 0.03, op(0.87)], [0.06, 0.05, 1.6], 'staal');
    }
  }
}

export function omRek(rek: Rek, dubbel: boolean): Hindernis {
  const [van, tot] = [Math.min(rek.voor, rek.achter), Math.max(rek.voor, rek.achter)];
  return { vlak: rechthoek(rek.van, van, rek.tot, tot), van: 0, tot: dubbel ? 2.6 : 1.2 };
}

export function bouwRekken(b: Bouwsel, { rekken, plekken }: Opstelling): Hindernis[] {
  const dubbel = plekken.some(({ boven }) => boven);
  return rekken.map((rek): Hindernis => {
    bouwRek(b, rek, dubbel);
    bouwOndergoten(b, rek);
    return omRek(rek, dubbel);
  });
}

/** De uittrekbare goten van de bovenste laag; één tekenopdracht, elk apart te bewegen. */
export function maakBovengoten(plekken: readonly Rekplek[], materiaal: THREE.Material) {
  const boven = plekken.filter((plek) => plek.boven);
  const b = maakBouwsel();
  b.doos([0, -0.018, 0], [0.085, 0.025, 1.78], 'staal');
  b.buis([-0.13, -0.05, -0.93], [0.13, -0.05, -0.93], 0.014, 'rood', 3);
  const goten = new THREE.InstancedMesh(b.klaar(), materiaal, Math.max(1, boven.length));
  goten.count = boven.length;
  const nummer = new Map(boven.map(({ id }, i) => [id, i]));
  const matrix = new THREE.Matrix4();
  const zet = (plek: Rekplek, uit: number) => {
    const i = nummer.get(plek.id);
    if (i === undefined) return;
    goten.setMatrixAt(i, zetMatrix(matrix, gootstand(plek, uit)));
    goten.instanceMatrix.needsUpdate = true;
  };
  boven.forEach((plek) => zet(plek, 0));
  return { goten, zet };
}
