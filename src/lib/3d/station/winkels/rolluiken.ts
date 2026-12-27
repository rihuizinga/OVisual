import * as THREE from 'three';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { doos, voegSamen } from '../basis/vormen';
import type { Winkelpand } from './pand';

interface Luik {
  pand: Winkelpand;
  isOpen: () => boolean;
}

const DUUR_S = 5;
const RIBBELS = 16;

/** Rolluik van één bij één meter; de bovenkant ligt op nul. */
const luikvorm = () =>
  voegSamen(
    Array.from({ length: RIBBELS }, (_, i) =>
      doos([1, 0.96 / RIBBELS, i % 2 ? 0.03 : 0.045], [0, -(i + 1) / RIBBELS, 0], {
        kleur: i % 2 ? '#80878c' : '#979ea3',
        ruw: 0.45,
        metaal: 0.5,
      }),
    ),
  );

/** Rolluiken voor winkels: omhoog als de zaak open is, dicht als die gesloten is. */
export function maakRolluiken(plaats: Bouwplaats) {
  const luiken: Record<Laag, Luik[]> = { boven: [], onder: [] };
  return {
    voeg: (pand: Winkelpand, open: () => boolean) => luiken[pand.laag].push({ pand, isOpen: open }),
    bouw() {
      for (const laag of ['boven', 'onder'] as const) if (luiken[laag].length > 0) bouwLuiken(plaats, laag, luiken[laag]);
    },
  };
}

function bouwLuiken(plaats: Bouwplaats, laag: Laag, luiken: readonly Luik[]) {
  const reeks = new THREE.InstancedMesh(luikvorm(), plaats.materialen.lak, luiken.length);
  reeks.frustumCulled = false;
  const standen: number[] = luiken.map(({ isOpen }) => (isOpen() ? 0 : 1));
  const [matrix, schaal] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const zet = (i: number) => {
    const { v, u, y, graden, breed, hoog } = luiken[i]!.pand;
    const hoek = (graden * Math.PI) / 180;
    // Aan de binnenkant van de pui, net achter het glas.
    matrix.makeRotationY(Math.PI - hoek).setPosition(v - Math.sin(hoek) * 0.1, y + hoog - 0.02, u + Math.cos(hoek) * 0.1);
    reeks.setMatrixAt(i, matrix.multiply(schaal.makeScale(breed - 0.2, Math.max(0.04, standen[i]!) * (hoog - 0.02), 1)));
  };
  luiken.forEach((_, i) => zet(i));
  plaats.bewegers.push({
    laag,
    groep: reeks,
    vanBuiten: 48,
    ververs(sec) {
      let anders = false;
      luiken.forEach(({ isOpen }, i) => {
        const nieuw = THREE.MathUtils.clamp(standen[i]! + (isOpen() ? -sec : sec) / DUUR_S, 0, 1);
        if (nieuw === standen[i]) return;
        standen[i] = nieuw;
        zet(i);
        anders = true;
      });
      if (anders) reeks.instanceMatrix.needsUpdate = true;
    },
  });
}

export type Rolluiken = ReturnType<typeof maakRolluiken>;
