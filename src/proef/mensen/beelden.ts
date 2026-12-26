import * as THREE from 'three';
import { maakBeeld } from '@/lib/3d/personage/beelden';

/** Standbeelden van dichtbij en licht, naast elkaar in brons. In de console: `kijk(hoek, hoogte, afstand, richt)` geeft een foto. */
export function toon(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c9d3da');
  scene.add(new THREE.HemisphereLight('#dfe9f2', '#6b6258', 1.6));
  const zon = new THREE.DirectionalLight('#fff0d8', 3);
  zon.position.set(3, 5, 4);
  zon.castShadow = true;
  zon.shadow.mapSize.set(2048, 2048);
  zon.shadow.normalBias = 0.02;
  scene.add(zon);
  const brons = new THREE.MeshStandardMaterial({ color: '#5d6f5c', roughness: 0.55, metalness: 0.25 });
  const aantallen = [false, true].map((licht, i) => {
    const { plek, normaal, index } = maakBeeld('hugo', licht);
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.BufferAttribute(plek, 3));
    vorm.setAttribute('normal', new THREE.BufferAttribute(normaal, 3));
    vorm.setIndex(new THREE.BufferAttribute(index, 1));
    const beeld = new THREE.Mesh(vorm, brons);
    beeld.position.x = i * 1.2;
    beeld.castShadow = beeld.receiveShadow = true;
    scene.add(beeld);
    return index.length / 3;
  });
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
  const kijk = (hoek = 0, hoogte = 1.2, afstand = 3.4, richt = 0.95, x = 0) => {
    renderer.setSize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, false);
    camera.aspect = canvas.width / canvas.height;
    camera.updateProjectionMatrix();
    camera.position.set(x + Math.sin(hoek) * afstand, hoogte, Math.cos(hoek) * afstand);
    camera.lookAt(x, richt, 0);
    renderer.render(scene, camera);
    return canvas.toDataURL('image/jpeg', 0.92);
  };
  kijk();
  Object.assign(window, { kijk, aantallen });
}
