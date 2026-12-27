import * as THREE from 'three';
import { MATEN } from '../model/maten';
import { achterplaatY, PLAAT } from '../model/onderdelen';
import type { Geparkeerd } from '../typen';

/**
 * Verzonnen kentekens. Op een echt Nederlands kenteken staan geen klinkers, dus een dier of "NEP" komt nooit echt voor en
 * hoort dus ook nooit bij iemands auto.
 */
const WOORDEN = ['NEP', 'AAP', 'UIL', 'KOE', 'BIJ', 'EGEL', 'POES', 'VOS', 'EEND', 'REE'] as const;
const LETTERS = 'AEIOU';
/** Zoveel verschillende platen staan er op één beeld. */
const [KOLOMMEN, RIJEN] = [4, 16];
export const PLATEN = KOLOMMEN * RIJEN;
const [BREED_PX, HOOG_PX] = [128, 32];

/** De tekst op plaat `nummer`; altijd met klinkers. */
export function kentekenVan(nummer: number): string {
  const n = nummer % PLATEN;
  return `${WOORDEN[n % WOORDEN.length]}-${String((n * 37 + 11) % 100).padStart(2, '0')}-${LETTERS[(n * 3) % LETTERS.length]}`;
}

/** Alle platen op één beeld: geel met zwarte letters en links een blauwe strook. */
function tekenPlaten(): THREE.CanvasTexture {
  const doek = document.createElement('canvas');
  [doek.width, doek.height] = [KOLOMMEN * BREED_PX, RIJEN * HOOG_PX];
  const stift = doek.getContext('2d');
  if (stift) {
    stift.fillStyle = '#f2b705';
    stift.fillRect(0, 0, doek.width, doek.height);
    [stift.textAlign, stift.textBaseline, stift.font] = ['center', 'middle', 'bold 25px Arial, sans-serif'];
    for (let i = 0; i < PLATEN; i++) {
      const [x, y] = [(i % KOLOMMEN) * BREED_PX, Math.floor(i / KOLOMMEN) * HOOG_PX];
      stift.fillStyle = '#1c3f94';
      stift.fillRect(x, y, 13, HOOG_PX);
      stift.fillStyle = '#15130c';
      stift.fillText(kentekenVan(i), x + 13 + (BREED_PX - 13) / 2, y + HOOG_PX / 2 + 2, BREED_PX - 20);
      stift.strokeRect(x + 0.5, y + 0.5, BREED_PX - 1, HOOG_PX - 1);
    }
  }
  const beeld = new THREE.CanvasTexture(doek);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 4;
  return beeld;
}

const [plek, stand, eigen] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];

/** De platen van de auto's vlak bij je, voor en achter, in één tekenopdracht. `standVan` zet een auto neer. */
export function maakKentekens(hoogstens: number, standVan: (auto: Geparkeerd, naar: THREE.Matrix4) => THREE.Matrix4) {
  const vorm = new THREE.PlaneGeometry(PLAAT.breed, PLAAT.hoog);
  const waar = new THREE.InstancedBufferAttribute(new Float32Array(hoogstens * 2 * 2), 2);
  vorm.setAttribute('waar', waar);
  const stof = new THREE.MeshStandardMaterial({ map: tekenPlaten(), roughness: 0.5 });
  stof.onBeforeCompile = (programma) => {
    programma.vertexShader = programma.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 waar;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (uv + waar) / vec2(${KOLOMMEN}.0, ${RIJEN}.0);`);
  };
  stof.customProgramCacheKey = () => 'kenteken';
  const beeld = new THREE.InstancedMesh(vorm, stof, hoogstens * 2);
  beeld.count = 0;
  beeld.frustumCulled = false;
  beeld.receiveShadow = true;
  return {
    beeld,
    toon(autos: readonly Geparkeerd[]) {
      autos.slice(0, hoogstens).forEach((auto, i) => {
        const [maat, n] = [MATEN[auto.soort], auto.kenteken % PLATEN];
        const half = maat.lang / 2 + 0.022;
        standVan(auto, stand);
        eigen.makeRotationY(Math.PI).setPosition(0, PLAAT.voorY, -half);
        beeld.setMatrixAt(i * 2, plek.multiplyMatrices(stand, eigen));
        eigen.makeTranslation(0, achterplaatY(maat), half);
        beeld.setMatrixAt(i * 2 + 1, plek.multiplyMatrices(stand, eigen));
        for (const deel of [i * 2, i * 2 + 1]) waar.setXY(deel, n % KOLOMMEN, RIJEN - 1 - Math.floor(n / KOLOMMEN));
      });
      beeld.count = Math.min(autos.length, hoogstens) * 2;
      beeld.instanceMatrix.needsUpdate = waar.needsUpdate = true;
    },
    opruimen() {
      stof.map?.dispose();
      stof.dispose();
      vorm.dispose();
      beeld.dispose();
    },
  };
}
