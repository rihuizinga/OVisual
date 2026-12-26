import * as THREE from 'three';
import { voltooi, type Werk } from '../../navigatie/werk';

const CEL_M = 0.5;
const KORREL_M = 0.36;
/** Kleinere vlakken zijn losse spullen; daar kijkt de camera gewoon langs. */
const KLEINSTE_M2 = 0.2;
const RAND_M = 2;

/** Waar muren, vloeren en plafonds zitten. Zo weet de camera waar hij niet doorheen mag. */
export interface Ruimte {
  dicht: (x: number, y: number, z: number) => boolean;
}

export const OPEN_LUCHT: Ruimte = { dicht: () => false };

const isMuur = (deel: THREE.Object3D): deel is THREE.Mesh => {
  if (!(deel instanceof THREE.Mesh) || deel instanceof THREE.InstancedMesh || deel instanceof THREE.BatchedMesh) return false;
  const materialen = [deel.material].flat() as THREE.Material[];
  return materialen.some(({ visible, transparent }) => visible && !transparent);
};

/** Loopt over een driehoek met stapjes die klein genoeg zijn om geen vakje over te slaan. */
function vul(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, zet: (x: number, y: number, z: number) => void) {
  const langs = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / KORREL_M));
  for (let i = 0; i <= langs; i++) {
    for (let j = 0; j <= langs - i; j++) {
      const [u, v] = [i / langs, j / langs];
      zet(a.x + (b.x - a.x) * u + (c.x - a.x) * v, a.y + (b.y - a.y) * u + (c.y - a.y) * v, a.z + (b.z - a.z) * u + (c.z - a.z) * v);
    }
  }
}

/** Zoveel driehoeken per hapje. */
const PER_HAP = 4000;

function* perDriehoek(
  groep: THREE.Object3D, kader: THREE.Box3, doe: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => void,
): Werk<void> {
  const hoeken = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  const [vlak, doos] = [new THREE.Triangle(), new THREE.Box3()];
  groep.updateMatrixWorld(true);
  const muren: THREE.Mesh[] = [];
  groep.traverse((deel) => isMuur(deel) && muren.push(deel));
  let gedaan = 0;
  for (const deel of muren) {
    const [plek, index] = [deel.geometry.getAttribute('position'), deel.geometry.index];
    const aantal = index ? index.count : plek.count;
    for (let i = 0; i + 2 < aantal; i += 3) {
      if (++gedaan % PER_HAP === 0) yield;
      hoeken.forEach((punt, k) => punt.fromBufferAttribute(plek, index ? index.getX(i + k) : i + k).applyMatrix4(deel.matrixWorld));
      vlak.set(...hoeken);
      if (vlak.getArea() >= KLEINSTE_M2 && doos.setFromPoints([...hoeken]).intersectsBox(kader)) doe(...hoeken);
    }
  }
}

export const meetRuimte = (groep: THREE.Object3D, kader: THREE.Box3): Ruimte => voltooi(werkRuimte(groep, kader));

/** Verdeelt een gebouw in blokjes van een halve meter en onthoudt welke gevuld zijn. */
export function* werkRuimte(groep: THREE.Object3D, kader: THREE.Box3): Werk<Ruimte> {
  const { min, max } = kader.clone().expandByScalar(RAND_M);
  const cellen = (maat: number) => Math.ceil(maat / CEL_M) + 1;
  const [breed, hoog, diep] = [cellen(max.x - min.x), cellen(max.y - min.y), cellen(max.z - min.z)];
  const vol = new Uint8Array(Math.ceil((breed * hoog * diep) / 8));
  const nummer = (x: number, y: number, z: number) => {
    const [i, j, k] = [Math.floor((x - min.x) / CEL_M), Math.floor((y - min.y) / CEL_M), Math.floor((z - min.z) / CEL_M)];
    return i < 0 || j < 0 || k < 0 || i >= breed || j >= hoog || k >= diep ? -1 : (j * diep + k) * breed + i;
  };
  const zet = (x: number, y: number, z: number) => {
    const n = nummer(x, y, z);
    if (n >= 0) vol[n >> 3]! |= 1 << (n & 7);
  };
  yield* perDriehoek(groep, kader, (a, b, c) => vul(a, b, c, zet));
  return {
    dicht(x, y, z) {
      const n = nummer(x, y, z);
      return n >= 0 && (vol[n >> 3]! & (1 << (n & 7))) !== 0;
    },
  };
}
