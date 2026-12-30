import * as THREE from 'three';
import { laatTekeningLos } from '../../licht/zuinig';

export { maakToeval } from '@/lib/rekenen/toeval';

export type Stift = CanvasRenderingContext2D;

/** Tekenvel voor een textuur. Zonder tekenmogelijkheid (in een test) blijft het leeg. */
export function tekenvel(breed: number, hoog: number, teken: (stift: Stift) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [breed, hoog];
  const stift = canvas.getContext('2d');
  if (stift) teken(stift);
  return canvas;
}

/** Herhalend patroon met een vaste maat in meters. */
export function patroon(
  [breed, hoog]: [number, number],
  [meterB, meterH]: [number, number],
  teken: (stift: Stift) => void,
): THREE.CanvasTexture {
  const beeld = new THREE.CanvasTexture(tekenvel(breed, hoog, teken));
  beeld.wrapS = beeld.wrapT = THREE.RepeatWrapping;
  beeld.repeat.set(1 / meterB, 1 / meterH);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 8;
  laatTekeningLos(beeld);
  return beeld;
}
