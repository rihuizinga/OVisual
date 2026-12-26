import * as THREE from 'three';
import type { Toneel } from './toneel';

const TIK_PX = 8;

/** Meldt het voorwerp waar je op tikt; slepen telt niet mee. Geeft terug hoe je stopt met luisteren. */
export function luisterNaarTik({ renderer, camera }: Toneel, groep: THREE.Object3D, bijTik: (geraakt: THREE.Object3D) => void) {
  const canvas = renderer.domElement;
  let begin: [number, number] | null = null;
  const raak = ({ clientX, clientY, isPrimary }: PointerEvent) => void (begin = isPrimary ? [clientX, clientY] : null);

  function laatLos({ clientX, clientY }: PointerEvent) {
    if (!begin || Math.hypot(clientX - begin[0], clientY - begin[1]) > TIK_PX) return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const plek = new THREE.Vector2(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
    const straal = new THREE.Raycaster();
    straal.setFromCamera(plek, camera);
    const geraakt = straal.intersectObject(groep, true)[0]?.object;
    if (geraakt) bijTik(geraakt);
  }

  canvas.addEventListener('pointerdown', raak);
  canvas.addEventListener('pointerup', laatLos);
  return () => {
    canvas.removeEventListener('pointerdown', raak);
    canvas.removeEventListener('pointerup', laatLos);
  };
}
