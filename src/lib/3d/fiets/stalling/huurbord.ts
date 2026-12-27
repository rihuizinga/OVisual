import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tekst } from './borden';

const [BREED_PX, HOOG_PX] = [512, 128];
const [BREED_M, HOOG_M] = [1.2, 0.3];
/** Boven je hoofd, zodat je het van ver ziet. */
const MIDDEN_Y = 2.3;

/** Geel bord aan beide kanten van een paal: hier kun je een fiets huren. */
export function maakHuurbord(x: number) {
  const doek = Object.assign(document.createElement('canvas'), { width: BREED_PX, height: HOOG_PX });
  const pen = doek.getContext('2d');
  if (pen) tekst(pen, [0, 0, BREED_PX, HOOG_PX], 'Huurfietsen', { vlak: '#e3b21e', inkt: '#1b2733', maat: 0.6 });
  const beeld = new THREE.CanvasTexture(doek);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 8;
  // Het bord geeft zelf een beetje licht, zodat je het in het donker ook leest.
  const materiaal = new THREE.MeshStandardMaterial({
    map: beeld, emissiveMap: beeld, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.6,
  });
  const kanten = [0, Math.PI].map((draai) =>
    new THREE.PlaneGeometry(BREED_M, HOOG_M).translate(0, 0, 0.045).rotateY(draai).translate(x, MIDDEN_Y, 0));
  const mesh = new THREE.Mesh(mergeGeometries(kanten), materiaal);
  kanten.forEach((kant) => kant.dispose());
  return {
    mesh,
    opruimen() {
      mesh.geometry.dispose();
      materiaal.dispose();
      beeld.dispose();
    },
  };
}
