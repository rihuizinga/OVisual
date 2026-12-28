import * as THREE from 'three';
import type { Rijtuig } from '../halte/gangcamera';
import type { Plaats } from '../typen';
import { voltooi, type Werk } from '../../navigatie/werk';
import { maakMuren, type Vrij } from './muren';

const CEL_M = 0.5;
const KORREL_M = 0.36;
/** Kleinere vlakken zijn losse spullen; daar kijkt de camera gewoon langs. */
const KLEINSTE_M2 = 0.2;
/** Een smalle paal, zoals een deurstijl, zou hier een blok van een halve meter worden. Daar kijkt de camera ook langs. */
const PAAL_M = 0.2;
const RAND_M = 2;

/** Waar muren, vloeren en plafonds zitten. Zo weet de camera waar hij niet doorheen mag. */
export interface Ruimte {
  dicht: (x: number, y: number, z: number) => boolean;
  /** Hoe ver je die kant op komt voor de eerste muur, precies gemeten. Zonder dit tast de camera met `dicht`. */
  vrij?: Vrij;
  /** Hoe dicht je bij een buitendeur bent, van 0 tot 1. Daar valt de gevel weg als die voor je staat. */
  bijDeur?: (ik: Plaats) => number;
  /** Zijn de wanden hier dun en precies, zoals in een trein? Dan kijkt de camera nergens even doorheen. */
  precies?: () => boolean;
  /** Stap je net uit de trein? Dan kijkt de camera door de wand heen. */
  doorTrein?: () => boolean;
  /** Het smalle voertuig waar je in loopt; daar volgt de camera het gangpad. */
  rijtuig?: () => Rijtuig | null;
}

export const OPEN_LUCHT: Ruimte = { dicht: () => false };

const isMuur = (deel: THREE.Object3D): deel is THREE.Mesh => {
  if (!(deel instanceof THREE.Mesh) || deel instanceof THREE.InstancedMesh || deel instanceof THREE.BatchedMesh) return false;
  const materialen = [deel.material].flat() as THREE.Material[];
  return materialen.some(({ visible, transparent }) => visible && !transparent);
};

type Hoeken = [THREE.Vector3, THREE.Vector3, THREE.Vector3];

/** Hoort dit vlak bij iets dat smal is en rechtop staat? */
function isPaal([a, b, c]: Readonly<Hoeken>, oppervlak: number): boolean {
  const langste = Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c));
  const rechtop = Math.max(a.y, b.y, c.y) - Math.min(a.y, b.y, c.y) > langste * 0.98;
  return rechtop && (2 * oppervlak) / langste < PAAL_M;
}

/** Loopt over een driehoek met stapjes die klein genoeg zijn om geen vakje over te slaan. */
function* vul(
  [a, b, c]: Readonly<Hoeken>, zet: (x: number, y: number, z: number) => void, rust: (stapjes: number) => boolean,
): Werk<void> {
  const langs = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / KORREL_M));
  for (let i = 0; i <= langs; i++) {
    if (rust(langs - i + 1)) yield;
    for (let j = 0; j <= langs - i; j++) {
      const [u, v] = [i / langs, j / langs];
      zet(a.x + (b.x - a.x) * u + (c.x - a.x) * v, a.y + (b.y - a.y) * u + (c.y - a.y) * v, a.z + (b.z - a.z) * u + (c.z - a.z) * v);
    }
  }
}

/** Zoveel stapjes per hapje. Eén vloer van driehonderd meter telt er al honderdduizenden, dus driehoeken tellen is niet genoeg. */
const PER_HAP = 20_000;
/** Een driehoek bekijken kost ook zonder stapjes tijd. */
const PER_DRIEHOEK = 5;

function maakRust() {
  let gedaan = 0;
  return (stapjes: number): boolean => {
    gedaan += stapjes;
    if (gedaan < PER_HAP) return false;
    gedaan = 0;
    return true;
  };
}

function* perDriehoek(
  groep: THREE.Object3D, kader: THREE.Box3, rust: (stapjes: number) => boolean, doe: (hoeken: Hoeken) => Werk<void>,
): Werk<void> {
  const hoeken: Hoeken = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [vlak, doos] = [new THREE.Triangle(), new THREE.Box3()];
  groep.updateMatrixWorld(true);
  const muren: THREE.Mesh[] = [];
  groep.traverse((deel) => isMuur(deel) && muren.push(deel));
  for (const deel of muren) {
    const [plek, index] = [deel.geometry.getAttribute('position'), deel.geometry.index];
    const aantal = index ? index.count : plek.count;
    for (let i = 0; i + 2 < aantal; i += 3) {
      if (rust(PER_DRIEHOEK)) yield;
      hoeken.forEach((punt, k) => punt.fromBufferAttribute(plek, index ? index.getX(i + k) : i + k).applyMatrix4(deel.matrixWorld));
      vlak.set(...hoeken);
      const oppervlak = vlak.getArea();
      if (oppervlak < KLEINSTE_M2 || isPaal(hoeken, oppervlak)) continue;
      if (doos.setFromPoints([...hoeken]).intersectsBox(kader)) yield* doe(hoeken);
    }
  }
}

export const meetRuimte = (groep: THREE.Object3D, kader: THREE.Box3): Ruimte => voltooi(werkRuimte(groep, kader));

/** Verdeelt een gebouw in blokjes van een halve meter en onthoudt welke gevuld zijn. */
export function* werkRuimte(groep: THREE.Object3D, kader: THREE.Box3): Werk<Ruimte> {
  const { min, max } = kader.clone().expandByScalar(RAND_M);
  // Het rooster ligt vast: bouwt iemand er iets aan, dan verschuiven de blokjes in de rest van het gebouw niet mee.
  min.divideScalar(CEL_M).floor().multiplyScalar(CEL_M);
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
  const rust = maakRust();
  const muren = maakMuren();
  const zetBeide = (x: number, y: number, z: number) => {
    zet(x, y, z);
    muren.raaktBlok(x, y, z);
  };
  yield* perDriehoek(groep, kader, rust, (hoeken) => {
    muren.zet(...hoeken);
    return vul(hoeken, zetBeide, rust);
  });
  return {
    vrij: muren.vrij,
    dicht(x, y, z) {
      const n = nummer(x, y, z);
      return n >= 0 && (vol[n >> 3]! & (1 << (n & 7))) !== 0;
    },
  };
}
