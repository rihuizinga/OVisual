import * as THREE from 'three';
import { patroon, spikkel } from '../../spoor/materialen';

/** Beton in ringen van vijf meter: naden, boutgaten en vochtstrepen. */
export function betonbeeld(): THREE.Texture {
  return patroon(1024, 10, (stift) => {
    stift.fillStyle = '#c9c5bd';
    stift.fillRect(0, 0, 1024, 1024);
    spikkel(stift, 1024, 16_000, [180, 210], 2);
    for (let i = 0; i < 60; i++) {
      const [x, lang] = [Math.random() * 1024, 80 + Math.random() * 380];
      stift.fillStyle = `rgba(${Math.random() < 0.3 ? '225, 222, 214' : '86, 78, 68'}, ${(0.05 + Math.random() * 0.12).toFixed(2)})`;
      stift.fillRect(x, Math.random() * 700, 2 + Math.random() * 9, lang);
    }
    for (const x of [0, 512]) {
      stift.fillStyle = '#58534b';
      stift.fillRect(x, 0, 6, 1024);
      stift.fillStyle = '#dedad2';
      stift.fillRect(x + 6, 0, 3, 1024);
      stift.fillStyle = '#6d675e';
      for (let y = 60; y < 1024; y += 128) for (const naast of [30, 474]) stift.fillRect(x + naast, y, 9, 12);
    }
    stift.fillStyle = '#7d776d';
    for (const y of [256, 768]) stift.fillRect(0, y, 1024, 3);
  });
}

/** Groen bord dat de vluchtweg wijst: een deur en een pijl. */
export function vluchtbeeld(): THREE.Texture {
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 128 });
  const stift = canvas.getContext('2d')!;
  stift.fillStyle = '#0c8a4d';
  stift.fillRect(0, 0, 256, 128);
  stift.fillStyle = '#f2fff7';
  stift.fillRect(172, 22, 50, 84);
  stift.fillRect(66, 57, 82, 14);
  stift.beginPath();
  stift.moveTo(28, 64);
  stift.lineTo(74, 32);
  stift.lineTo(74, 96);
  stift.fill();
  stift.fillStyle = '#0c8a4d';
  stift.fillRect(180, 30, 34, 76);
  const beeld = new THREE.CanvasTexture(canvas);
  beeld.colorSpace = THREE.SRGBColorSpace;
  return beeld;
}
