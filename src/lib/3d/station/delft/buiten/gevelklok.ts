import * as THREE from 'three';
import { klok } from '@/lib/nederlandseTijd';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { plak } from '../../basis/bordenvel';
import { Oppervlak } from '../../basis/oppervlak';

const VEL = { breed: 256, hoog: 96 };
export interface Klokplek {
  v: number;
  u: number;
  y: number;
  uit: number;
  hoog: number;
}

/**
 * Dunne witte cijfers, zwakker dan de letters ernaast en zonder rand, met de echte Nederlandse tijd.
 * Tekent alleen opnieuw als de minuut verandert.
 */
export function hangGevelklokken(plaats: Bouwplaats, plekken: readonly Klokplek[]) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [VEL.breed, VEL.hoog];
  const beeld = new THREE.CanvasTexture(canvas);
  beeld.colorSpace = THREE.SRGBColorSpace;
  const vlak = new Oppervlak();
  for (const { v, u, y, uit, hoog } of plekken) {
    plak(vlak, VEL, { x: 0, y: 0, b: VEL.breed, h: VEL.hoog }, [(hoog * VEL.breed) / VEL.hoog, hoog], { x: v, y, z: u, graden: uit });
  }
  const stof = new THREE.MeshBasicMaterial({ map: beeld, transparent: true, opacity: 0.7, depthWrite: false });
  const groep = new THREE.Mesh(vlak.bouw(), stof);
  let vorige = '';
  const ververs = () => {
    const tijd = klok(new Date().toISOString());
    const stift = tijd === vorige ? null : canvas.getContext('2d');
    if (!stift) return;
    vorige = tijd;
    stift.clearRect(0, 0, VEL.breed, VEL.hoog);
    stift.fillStyle = '#ffffff';
    [stift.textAlign, stift.textBaseline, stift.font] = ['center', 'middle', `300 84px ${BORDLETTER}`];
    stift.fillText(tijd, VEL.breed / 2, VEL.hoog * 0.54, VEL.breed - 8);
    beeld.needsUpdate = true;
  };
  ververs();
  plaats.bewegers.push({ laag: 'boven', groep, ververs });
}
