import * as THREE from 'three';
import { maakBeeld } from '@/lib/3d/personage/beelden';

const [DONKER, GROEN] = [new THREE.Color('#4d3522'), new THREE.Color('#5c7565')];

/** Donker brons warm bruin, met een zweem groen waar regen blijft liggen en langs loopt. */
function brons(plek: Float32Array, normaal: Float32Array): Float32Array {
  const [uit, kleur] = [new Float32Array(plek.length), new THREE.Color()];
  for (let i = 0; i < plek.length; i += 3) {
    const [x, y, z] = [plek[i]!, plek[i + 1]!, plek[i + 2]!];
    const loop = 0.5 + 0.5 * Math.sin(x * 23 + Math.sin(y * 5 + z * 7) * 2) * Math.cos(z * 19);
    kleur.lerpColors(DONKER, GROEN, 0.03 + 0.08 * Math.max(0, normaal[i + 1]!) + 0.06 * loop * loop).toArray(uit, i);
  }
  return uit;
}

/**
 * Hugo in drie maten en de beelden van het stadhuis naast elkaar, in brons.
 * In de console: `kijk(hoek, hoogte, afstand, richt)` geeft een foto.
 */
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
  const stof = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 });
  const hugo = [['hugo', 'dichtbij'], ['hugo', 'midden'], ['hugo', 'ver']] as const;
  const rij = [...hugo, ['wachterlinks'], ['justitia'], ['wachterrechts']] as const;
  const aantallen = rij.map(([soort, maat], i) => {
    const { plek, normaal, index } = maakBeeld(soort, maat);
    const vorm = new THREE.BufferGeometry();
    vorm.setAttribute('position', new THREE.BufferAttribute(plek, 3));
    vorm.setAttribute('normal', new THREE.BufferAttribute(normaal, 3));
    vorm.setAttribute('color', new THREE.BufferAttribute(brons(plek, normaal), 3));
    vorm.setIndex(new THREE.BufferAttribute(index, 1));
    const beeld = new THREE.Mesh(vorm, stof);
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
