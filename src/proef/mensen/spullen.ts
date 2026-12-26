import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { maakHandproducten } from '@/lib/3d/winkel/product/inHand';
import { maakAf } from '@/lib/3d/winkel/werk';
import { toonRij, type Rol } from '../hulp/rij';

const PRODUCTEN = ['colablik', 'water', 'broodje-kaas', 'stokbrood-gezond', 'ijskoffie', 'reep-melk', 'chips', 'appel'];

function tas() {
  const groep = new THREE.Group();
  const stof = new THREE.MeshStandardMaterial({ color: '#1f7ac2', roughness: 0.7 });
  const hengsel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.006, 8, 24, Math.PI), stof);
  hengsel.position.y = 0.19;
  hengsel.scale.y = 1.3;
  groep.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.13), stof), hengsel);
  return groep;
}

/** Echte producten uit de winkel in de hand, en als laatste een boodschappentas tijdens het lopen. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const los = maakAf(maakHandproducten());
  const dingen: THREE.Object3D[] = [...PRODUCTEN.map((id) => los.maak(id)), tas()];
  const rol = dingen.map((_, i): Rol => {
    const uiterlijk = willekeurigUiterlijk(toeval);
    return [uiterlijk, i === PRODUCTEN.length ? { gebaar: 'lopen', snelheid: 1.3 } : {}];
  });
  const figuren = toonRij(canvas, rol, 1.6);
  dingen.forEach((ding, i) => figuren.houd(i, ding));
  Object.assign(window, { figuren, dingen });
}
