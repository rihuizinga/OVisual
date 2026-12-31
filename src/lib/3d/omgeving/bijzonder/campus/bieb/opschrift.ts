import * as THREE from 'three';
import { KANTINE } from './meubels';
import { HAL_Y, plek } from './plan';

/** Los opschrift op de houten bar. Alleen opbouwen zolang het interieur zichtbaar is. */
export function maakOpschrift() {
  if (typeof document === 'undefined') return null;
  const doek = document.createElement('canvas');
  doek.width = 1024;
  doek.height = 192;
  const pen = doek.getContext('2d');
  if (!pen) return null;
  pen.font = 'bold 168px Georgia, serif';
  pen.fillStyle = '#181315';
  pen.textAlign = 'right';
  pen.fillText('Coffee', 544, 153, 536);
  pen.textAlign = 'left';
  pen.fillText('star', 675, 153, 343);
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const r = i % 2 ? 29 : 64;
    pen.lineTo(609 + Math.sin(a) * r, 104 - Math.cos(a) * r);
  }
  pen.closePath();
  pen.fillStyle = '#ffce30';
  pen.fill();
  pen.strokeStyle = '#181315';
  pen.lineWidth = 9;
  pen.lineJoin = 'round';
  pen.stroke();
  const map = new THREE.CanvasTexture(doek);
  map.colorSpace = THREE.SRGBColorSpace;
  const materiaal = new THREE.MeshBasicMaterial({ map, alphaTest: 0.42 });
  const bord = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), materiaal);
  const { u, v, half } = KANTINE;
  const [x, z] = plek(u + half[0] + 0.008, v);
  const [ax, az] = plek(u, v);
  bord.position.set(x, HAL_Y + 0.49, z);
  bord.rotation.y = Math.atan2(x - ax, z - az);
  return bord;
}
