import * as THREE from 'three';

const AANTAL = 14;
const [LEVEN_SEC, HOOG_M] = [1.6, 0.2];

function wolkje(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const stift = canvas.getContext('2d')!;
  const zacht = stift.createRadialGradient(16, 16, 0, 16, 16, 16);
  zacht.addColorStop(0, 'rgba(255,255,255,0.9)');
  zacht.addColorStop(1, 'rgba(255,255,255,0)');
  stift.fillStyle = zacht;
  stift.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

/** Damp boven een warme beker: zachte wolkjes die opstijgen en vervagen. */
export function maakStoom() {
  const vorm = new THREE.BufferGeometry();
  const [plekken, kleuren] = [new Float32Array(AANTAL * 3), new Float32Array(AANTAL * 4).fill(1)];
  vorm.setAttribute('position', new THREE.BufferAttribute(plekken, 3));
  vorm.setAttribute('color', new THREE.BufferAttribute(kleuren, 4));
  const verf = new THREE.PointsMaterial({ map: wolkje(), size: 0.055, vertexColors: true, transparent: true, depthWrite: false });
  const punten = new THREE.Points(vorm, verf);
  punten.frustumCulled = false;
  punten.renderOrder = 4;
  let tijd = 0;
  return {
    punten,
    /** `bronnen` zijn de randen van de warme bekers. */
    ververs(sec: number, bronnen: readonly THREE.Vector3[], sterkte: number) {
      punten.visible = bronnen.length > 0;
      if (!punten.visible) return;
      tijd += sec;
      for (let i = 0; i < AANTAL; i++) {
        const { x, y, z } = bronnen[i % bronnen.length]!;
        const deel = (tijd / LEVEN_SEC + i * 0.618) % 1;
        const zwier = Math.sin(tijd * 1.7 + i * 2.4) * 0.018 * deel;
        plekken.set([x + zwier + Math.sin(i * 5.1) * 0.016, y + deel * HOOG_M, z + Math.cos(i * 3.7) * 0.016], i * 3);
        kleuren[i * 4 + 3] = Math.sin(deel * Math.PI) * 0.3 * sterkte;
      }
      for (const naam of ['position', 'color']) vorm.getAttribute(naam).needsUpdate = true;
    },
  };
}
