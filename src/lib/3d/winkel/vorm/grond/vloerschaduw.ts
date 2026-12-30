import * as THREE from 'three';
import { laatTekeningLos } from '../../../licht/zuinig';
import { inWinkel } from '../../indeling/stelsel';
import type { Indeling, Meubel } from '../../indeling/typen';

const PX_PER_M = 56;
/** Schaduw net buiten beeld tekenen en terugschuiven: zo werkt een zachte rand in elke browser. */
const OPZIJ = 4000;

function hoeken(meubel: Meubel) {
  const [half, ruim] = [meubel.breed / 2, 0.02];
  const punten = [[-half, 0], [half, meubel.diep]].map(([rechts, voor]) => inWinkel(meubel, rechts!, voor!));
  const [xs, zs] = [punten.map(([x]) => x), punten.map(([, z]) => z)];
  return { x0: Math.min(...xs) - ruim, x1: Math.max(...xs) + ruim, z0: Math.min(...zs) - ruim, z1: Math.max(...zs) + ruim };
}

/** Zachte donkere rand op de vloer onder alles wat erop staat. Zonder dit lijken meubels te zweven. */
export function maakVloerschaduw({ breed, diep, meubels }: Indeling): THREE.Mesh {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.ceil(breed * PX_PER_M), Math.ceil(diep * PX_PER_M)];
  const stift = canvas.getContext('2d')!;
  const teken = (vaagheid: number, kracht: number, groei: number, licht = 0.45) => {
    stift.shadowBlur = vaagheid * PX_PER_M;
    stift.shadowOffsetX = OPZIJ;
    for (const meubel of meubels) {
      // Onder een tafel of kruk komt licht door.
      const open = meubel.soort === 'tafel' || meubel.soort === 'bar';
      stift.shadowColor = `rgba(24,20,16,${open ? kracht * licht : kracht})`;
      const { x0, x1, z0, z1 } = hoeken(meubel);
      const [x, y] = [(x0 - groei + breed / 2) * PX_PER_M - OPZIJ, (z0 - groei + diep) * PX_PER_M];
      stift.fillRect(x, y, (x1 - x0 + groei * 2) * PX_PER_M, (z1 - z0 + groei * 2) * PX_PER_M);
    }
  };
  teken(0.9, 0.36, 0, 0.9);
  teken(0.16, 0.6, 0);
  // Ook langs de wanden is het iets donkerder.
  stift.shadowBlur = 0.6 * PX_PER_M;
  stift.shadowColor = 'rgba(24,20,16,0.3)';
  const [b, h] = [canvas.width, canvas.height];
  for (const [x, y, w, d] of [[-40, 0, 40, h], [b, 0, 40, h], [0, -40, b, 40]] as const) stift.fillRect(x - OPZIJ, y, w, d);
  const kaart = new THREE.CanvasTexture(canvas);
  kaart.colorSpace = THREE.SRGBColorSpace;
  laatTekeningLos(kaart);
  const vorm = new THREE.PlaneGeometry(breed, diep).rotateX(-Math.PI / 2).translate(0, 0.014, -diep / 2);
  const mesh = new THREE.Mesh(vorm, new THREE.MeshBasicMaterial({ map: kaart, transparent: true, depthWrite: false }));
  mesh.renderOrder = 1;
  return mesh;
}
