import * as THREE from 'three';

export type Stift = CanvasRenderingContext2D;

/** Tekenvel voor een textuur. Zonder tekenmogelijkheid (in een test) blijft het leeg. */
export function tekenvel(breed: number, hoog: number, teken: (stift: Stift) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [breed, hoog];
  const stift = canvas.getContext('2d');
  if (stift) teken(stift);
  return canvas;
}

/** Vast toeval: het station ziet er elke keer hetzelfde uit. */
export function maakToeval(zaad: number): () => number {
  let stand = zaad;
  return () => {
    stand = (stand * 1664525 + 1013904223) % 4294967296;
    return stand / 4294967296;
  };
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
  return beeld;
}
