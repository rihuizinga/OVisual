import * as THREE from 'three';
import { laatTekeningLos } from '../licht/zuinig';

/** Tekent een herhalend patroon, zodat er geen losse afbeeldingen nodig zijn. */
export function patroon(maat: number, meters: number, teken: (stift: CanvasRenderingContext2D) => void): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = maat;
  teken(canvas.getContext('2d')!);
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.wrapS = textuur.wrapT = THREE.RepeatWrapping;
  textuur.repeat.set(1 / meters, 1 / meters);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 8;
  laatTekeningLos(textuur);
  return textuur;
}

export function spikkel(stift: CanvasRenderingContext2D, maat: number, aantal: number, grijs: [number, number], korrel: number) {
  for (let i = 0; i < aantal; i++) {
    const g = Math.round(grijs[0] + Math.random() * (grijs[1] - grijs[0]));
    stift.fillStyle = `rgb(${g}, ${g - 3}, ${g - 8})`;
    stift.fillRect(Math.random() * maat, Math.random() * maat, korrel, korrel);
  }
}

export function maakMaterialen() {
  const tegels = patroon(256, 1.8, (stift) => {
    stift.fillStyle = '#a5a5a1';
    stift.fillRect(0, 0, 256, 256);
    spikkel(stift, 256, 5000, [150, 178], 2);
    stift.strokeStyle = '#8a8a86';
    stift.lineWidth = 1.5;
    for (let i = 0; i <= 6; i++) {
      const lijn = (i * 256) / 6;
      stift.strokeRect(lijn, -5, 0.1, 270);
      stift.strokeRect(-5, lijn, 270, 0.1);
    }
  });
  const grind = patroon(256, 2, (stift) => {
    stift.fillStyle = '#6f675e';
    stift.fillRect(0, 0, 256, 256);
    spikkel(stift, 256, 5000, [70, 150], 5);
  });
  const standaard = (opties: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(opties);
  return {
    perron: [standaard({ map: tegels, roughness: 0.42 }), standaard({ color: '#77756f', roughness: 0.95 })],
    grind: standaard({ map: grind, roughness: 1 }),
    rail: standaard({ color: '#8d8a86', roughness: 0.35, metalness: 0.8 }),
    biels: standaard({ color: '#8b877e', roughness: 0.95 }),
    rand: standaard({ color: '#f4f4ee', roughness: 0.7 }),
    kap: standaard({
      color: '#dfe5ea', roughness: 0.25, metalness: 0.2,
      transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false,
    }),
    paal: standaard({ color: '#5d6469', roughness: 0.5, metalness: 0.6 }),
    trap: standaard({ color: '#3a3d42', roughness: 0.9 }),
    trede: standaard({ color: '#a9a9a4', roughness: 0.8 }),
    neus: standaard({ color: '#ffc917', roughness: 0.6 }),
    schacht: standaard({ color: '#4a4d52', roughness: 0.9, side: THREE.BackSide }),
    onzichtbaar: standaard({ visible: false }),
    lamp: standaard({ color: '#fff1d0', emissive: '#ffd79a', emissiveIntensity: 3, userData: { gloed: 3 } }),
    hal: {
      wand: standaard({ color: '#b9b4aa', roughness: 0.55, side: THREE.BackSide }),
      plafond: standaard({ color: '#8d8f90', roughness: 0.8, side: THREE.BackSide }),
      vloer: standaard({ color: '#4b4845', roughness: 1, side: THREE.BackSide }),
      /** Aan de kopse kanten loopt de tunnel het donker in. */
      opening: standaard({ visible: false }),
    },
    hek: standaard({ color: '#bcd3dd', roughness: 0.1, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
  };
}

export type Materialen = ReturnType<typeof maakMaterialen>;
