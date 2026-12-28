import * as THREE from 'three';
import { toeval } from '../../../pand/uiterlijk/toeval';
import { EI } from './maten';

/** Zoveel glasplaten van top tot punt, en rondom. */
const [RIJEN, ROND] = [10, 16];
/** Zoveel van elke plaat blijft over naast de stalen randen, en zoveel ligt het staal dieper dan het glas. */
const [GLAS, DIEPER] = [0.93, 0.985];

type Plaat = readonly THREE.Vector3[];

/** Punt op de rechterhelft. Wat over het midden steekt, wordt daar afgesneden: daar raken de helften elkaar. */
function punt(rij: number, rond: number): THREE.Vector3 {
  const [hoek, draai] = [(rij / RIJEN) * Math.PI, (rond / ROND) * 2 * Math.PI];
  const [langs, uit] = [Math.cos(hoek) * EI.lang, Math.sin(hoek)];
  const [x, z] = [Math.cos(draai) * uit * EI.breed, Math.sin(draai) * uit * EI.diep];
  const [sin, cos] = [Math.sin(EI.scheef), Math.cos(EI.scheef)];
  return new THREE.Vector3(Math.max(0, EI.x + langs * sin + x * cos), EI.y + langs * cos - x * sin, z);
}

/** Alle glasplaten van het hart, elk met de hoeken tegen de klok in van buiten gezien. */
export function glasplaten(): Plaat[] {
  const uit: Plaat[] = [];
  for (let rij = 0; rij < RIJEN; rij++) {
    for (let rond = 0; rond < ROND; rond++) {
      const hoeken = [punt(rij, rond), punt(rij, rond + 1), punt(rij + 1, rond + 1), punt(rij + 1, rond)];
      if (hoeken.every(({ x }) => x < 0.01)) continue;
      uit.push(hoeken, hoeken.map(({ x, y, z }) => new THREE.Vector3(-x, y, z)).reverse());
    }
  }
  return uit;
}

/** Platte vlakken: elke plaat vangt het licht net anders, zoals het echte glas. */
function maakVorm(
  platen: readonly Plaat[], maat: (plaat: Plaat, midden: THREE.Vector3) => Plaat, kleur?: (i: number) => THREE.Color,
) {
  const [punten, kleuren]: [number[], number[]] = [[], []];
  platen.forEach((plaat, i) => {
    const midden = plaat.reduce((som, hoek) => som.add(hoek), new THREE.Vector3()).divideScalar(plaat.length);
    const hoeken = maat(plaat, midden);
    const tint = kleur?.(i) ?? new THREE.Color(1, 1, 1);
    for (const n of [0, 1, 2, 0, 2, 3]) {
      punten.push(...hoeken[n]!.toArray());
      kleuren.push(...tint.toArray());
    }
  });
  const vorm = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(punten, 3))
    .setAttribute('color', new THREE.Float32BufferAttribute(kleuren, 3));
  vorm.computeVertexNormals();
  return vorm;
}

const HART = new THREE.Vector3(0, EI.y, 0);

export function bouwHart() {
  const platen = glasplaten();
  return {
    glas: maakVorm(platen, (plaat, midden) => plaat.map((hoek) => hoek.clone().sub(midden).multiplyScalar(GLAS).add(midden)),
      (i) => new THREE.Color('#0d1fd0').multiplyScalar(0.65 + 0.7 * toeval('blauwhart', i))),
    staal: maakVorm(platen, (plaat) => plaat.map((hoek) => hoek.clone().sub(HART).multiplyScalar(DIEPER).add(HART))),
  };
}
