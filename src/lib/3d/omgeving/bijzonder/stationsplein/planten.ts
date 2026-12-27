import * as THREE from 'three';
import { oppervlak } from '@/lib/wegen/grenzen';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Punt } from '../../../spoor/spoorpad';
import { perVak } from '../../vakken';
import { driehoeken } from '../../straat/vormen';
import { naasteRand } from '../../spullen/naasteRand';
import { ligtOp } from '../../straat/kaart/zoekGrond';

export interface Beplanting {
  /** Pollen per vierkante meter, en hoeveel hoger en breder ze zijn dan op het plein. */
  perM2: number;
  hoger: number;
  breder: number;
  /** Tot zoveel meter van de rand staat het vol; verderop blijft er veel aarde bloot. Zonder dit staat het overal even dicht. */
  rand?: number;
  /** Kleuren in de winter. */
  winter: readonly string[];
}

const SPRIETEN = 13;
/** Verderop staat elke pol er met een paar bredere sprieten, en heel ver zie je hem niet meer. */
const [GROF, FIJN_TOT_M, ZICHT_M] = [4, 14, 110];
/** Pollen per vak van deze maat: wat achter je ligt wordt dan niet getekend. */
const VAK_M = 24;
/** Van de pollen verder van de rand blijft dit deel staan. */
const IN_HET_MIDDEN = 0.3;

export interface Pol {
  plek: Punt;
  breed: number;
  hoog: number;
  draai: number;
  kleur: string;
}

const WINTER = ['#6e5a3c', '#7d6a48', '#5a4a34', '#59603a', '#48532f', '#66683f'];
/** Laag groen met hier en daar een struikje. */
const PLEINPLANTEN: Beplanting = { perM2: 5, hoger: 1, breder: 1, winter: WINTER };
const ZOMER = ['#5a6b35', '#6c7b40', '#4a5a2e', '#7c8450', '#56663c', '#80743e'];
const BLOEI = ['#d9b52e', '#c9a227'];

/** In de zomer groen met gele bloemen; in de winter vooral bruin, met een enkele late bloem. `maand` is 0 voor januari. */
function kleuren(maand: number, winter: readonly string[]): { gewoon: readonly string[]; bloei: number } {
  if (maand >= 3 && maand <= 8) return { gewoon: ZOMER, bloei: 0.2 };
  return maand === 9 ? { gewoon: [...ZOMER, ...winter], bloei: 0.1 } : { gewoon: winter, bloei: 0.03 };
}

/** Verdeelt pollen gelijkmatig over de plantvakken, elke keer op dezelfde plek. Op `platen` groeit niets. */
export function strooi(
  bedden: readonly Punt[][][], platen: readonly Punt[][][], maand: number, { perM2, hoger, breder, rand, winter } = PLEINPLANTEN,
): Pol[] {
  const toeval = maakGemengdToeval(2611);
  const { gewoon, bloei } = kleuren(maand, winter);
  const pollen: Pol[] = [];
  for (const vlak of bedden.flatMap((ringen) => driehoeken(ringen))) {
    const [a, b, c] = vlak;
    const aantal = Math.floor(Math.abs(oppervlak(vlak)) * perM2 + toeval());
    for (let i = 0; i < aantal; i++) {
      let [u, v] = [toeval(), toeval()];
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      const plek: Punt = [a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v];
      const struik = toeval() < 0.05;
      const [hoog, breed, draai, worp, keus] = [toeval(), toeval(), toeval(), toeval(), toeval()];
      if (platen.some((plaat) => ligtOp(plek, plaat))) continue;
      if (rand && draai > IN_HET_MIDDEN && !bedden.some(([buiten]) => naasteRand(plek, buiten!, rand))) continue;
      const tinten = !struik && worp < bloei ? BLOEI : gewoon;
      pollen.push({
        plek, draai: draai * Math.PI * 2, kleur: tinten[Math.floor(keus * tinten.length)]!,
        hoog: (struik ? 0.8 + hoog * 0.5 : 0.22 + hoog * 0.33) * hoger,
        breed: (struik ? 0.9 + breed * 0.5 : 0.4 + breed * 0.4) * breder,
      });
    }
  }
  return pollen;
}

/** Eén pol: dunne sprieten die van het midden naar buiten wijzen, een meter hoog en breed. */
function bouwPol(sprieten = SPRIETEN): THREE.BufferGeometry {
  const [plek, kleur]: [number[], number[]] = [[], []];
  const toeval = maakGemengdToeval(7);
  for (let i = 0; i < sprieten; i++) {
    const hoek = ((i + toeval() * 0.7) / sprieten) * Math.PI * 2;
    const [c, s, ver, top] = [Math.cos(hoek), Math.sin(hoek), 0.12 + toeval() * 0.42, 0.55 + toeval() * 0.4];
    const dwars = (0.028 * SPRIETEN) / sprieten;
    plek.push(-s * dwars, 0, c * dwars, s * dwars, 0, -c * dwars, c * ver, top, s * ver);
    for (const licht of [0.4, 0.4, 1.2]) kleur.push(licht, licht, licht);
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('color', new THREE.Float32BufferAttribute(kleur, 3));
  vorm.computeVertexNormals();
  return vorm;
}

type Hoogte = (x: number, z: number) => number;

function zetReeks(pollen: readonly Pol[], vorm: THREE.BufferGeometry, materiaal: THREE.Material, [mx, mz]: Punt, y: Hoogte) {
  const reeks = new THREE.InstancedMesh(vorm, materiaal, pollen.length);
  const [stand, op, as, tint] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Color()];
  pollen.forEach(({ plek: [x, z], breed, hoog, draai, kleur }, i) => {
    stand.compose(new THREE.Vector3(x - mx, y(x, z), z - mz), op.setFromAxisAngle(as, draai), new THREE.Vector3(breed, hoog, breed));
    reeks.setMatrixAt(i, stand);
    reeks.setColorAt(i, tint.set(kleur));
  });
  reeks.computeBoundingSphere();
  reeks.receiveShadow = true;
  return reeks;
}

/** Alle planten, met hun voet op de hoogte van de grond, in vakken die vlak bij je fijn zijn en verderop eenvoudig. */
export function bouwPlanten(pollen: readonly Pol[], materiaal: THREE.Material, y: Hoogte) {
  const [fijn, grof] = [bouwPol(), bouwPol(GROF)];
  const groep = new THREE.Group();
  const reeksen: THREE.InstancedMesh[] = [];
  for (const { midden, leden } of perVak(pollen, VAK_M, ({ plek }) => plek)) {
    const [dichtbij, verder] = [zetReeks(leden, fijn, materiaal, midden, y), zetReeks(leden, grof, materiaal, midden, y)];
    // De afstand telt vanaf het midden van het vak; de halve maat erbij houdt alles vlak bij je fijn.
    const keus = new THREE.LOD().addLevel(dichtbij, 0).addLevel(verder, FIJN_TOT_M + VAK_M / 2).addLevel(new THREE.Object3D(), ZICHT_M);
    keus.position.set(midden[0], 0, midden[1]);
    groep.add(keus);
    reeksen.push(dichtbij, verder);
  }
  return {
    groep,
    opruimen() {
      reeksen.forEach((reeks) => reeks.dispose());
      fijn.dispose();
      grof.dispose();
    },
  };
}
