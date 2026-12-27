import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import { BLOKSTRAAL_M } from './blokken';
import { SPELING_M, type Dakraster } from './dakraster';
import { maakHorizon, OMHOOG_M, STRALEN, type Horizon } from './horizon';
import { grensVan } from './schuil';

/** Een hapje, in richtingen en in dingen. Tellen en niet klokken: op een telefoon loopt de klok in hele milliseconden. */
const [STRALEN_PER_HAP, BLOKKEN_PER_HAP] = [120, 200];
/** Zo lang duurt een vlot beeld. Komen de beelden trager, dan mag er per beeld naar verhouding meer, tot dit aantal hapjes. */
const [BEELD_MS, HAPPEN] = [17, 6];
/** Ga je per beeld verder dan dit, dan zit je in een rijdende trein of ben je ergens neergezet. */
const SPRONG_M = 1;
/** Zo dicht bij het vorige antwoord hoeft er geen nieuw te komen. */
const MERKBAAR_M = 0.3;
/** Verder vooruit rekenen we niet; bij een ruk van de camera kom je daar toch niet. */
const VOORUIT_M = 8;

/** Wat er schuilgaat, gezien vanaf `midden`. */
interface Antwoord {
  midden: THREE.Vector3;
  /** De tegels waarmee gerekend is. Komt of gaat er een, dan telt het antwoord niet meer. */
  welke: string;
  schuil: ReadonlySet<THREE.Object3D>;
}

const plek = new THREE.Vector3();
const doos = new THREE.Box3();

function vakSchuilt(horizon: Horizon, midden: THREE.Vector3, vak: THREE.Object3D, blokken: Float32Array): boolean {
  for (let i = 0; i < blokken.length; i += 3) {
    plek.set(blokken[i]!, blokken[i + 2]!, blokken[i + 1]!).applyMatrix4(vak.matrixWorld);
    if (!horizon.verbergt(plek.x - midden.x, plek.z - midden.z, BLOKSTRAAL_M, plek.y)) return false;
  }
  return true;
}

/** Een los nagebouwd ding telt als één rond blok. Wat rondvliegt heeft geen vaste plek en gaat nooit schuil. */
function dingSchuilt(horizon: Horizon, midden: THREE.Vector3, ding: THREE.Mesh): boolean {
  const grens = ding.frustumCulled && grensVan(ding);
  if (!grens) return false;
  const { min, max } = doos.copy(grens).applyMatrix4(ding.matrixWorld);
  const straal = Math.hypot(max.x - min.x, max.z - min.z) / 2;
  return horizon.verbergt((min.x + max.x) / 2 - midden.x, (min.z + max.z) / 2 - midden.z, straal, max.y);
}

function* zoekUit(groep: THREE.Object3D, tegels: readonly THREE.Object3D[], midden: THREE.Vector3): Werk<Omit<Antwoord, 'welke'>> {
  const terug = new THREE.Matrix4();
  const horizon = maakHorizon(midden.y, tegels.map((tegel) => ({
    raster: tegel.userData.daken as Dakraster, oog: midden.clone().applyMatrix4(terug.copy(tegel.matrixWorld).invert()),
  })));
  const schuil = new Set<THREE.Object3D>();
  if (horizon.onderDak) return { midden, schuil };
  for (let i = 0; i < STRALEN; i++) {
    if (i % STRALEN_PER_HAP === 0) yield;
    horizon.kijk(i);
  }
  yield;
  const dingen: THREE.Mesh[] = [];
  groep.traverse((deel) => deel instanceof THREE.Mesh && dingen.push(deel));
  let gedaan = 0;
  for (const ding of dingen) {
    const blokken = ding.userData.blokken as Float32Array | undefined;
    if (blokken ? vakSchuilt(horizon, midden, ding, blokken) : dingSchuilt(horizon, midden, ding)) schuil.add(ding);
    gedaan += (blokken?.length ?? 3) / 3;
    if (gedaan < BLOKKEN_PER_HAP) continue;
    gedaan = 0;
    yield;
  }
  return { midden, schuil };
}

/**
 * Weet welke vakken helemaal achter andere huizen schuilgaan. Het rekenwerk loopt over een paar beelden, vooruit in de richting waarin
 * je oog beweegt. Het vorige antwoord telt zolang je oog er dichtbij blijft; anders is er geen antwoord en is alles te zien.
 */
export function maakVerberger(groep: THREE.Object3D) {
  const vorige = new THREE.Vector3(Infinity, 0, 0);
  const vaart = new THREE.Vector3();
  let antwoord: Antwoord | null = null;
  let werk: ReturnType<typeof zoekUit> | null = null;
  let [beelden, duur] = [0, 6];
  let [tegels, welke]: [THREE.Object3D[], string] = [[], ''];
  let geldig = false;
  let toen = performance.now();

  function hoeveelHapjes(): number {
    const nu = performance.now();
    const hapjes = Math.min(HAPPEN, Math.max(1, Math.round((nu - toen) / BEELD_MS)));
    toen = nu;
    return hapjes;
  }

  function kijkTegels() {
    tegels = [];
    groep.traverseVisible((deel) => deel.userData.daken && tegels.push(deel));
    welke = tegels.map(({ id, userData }) => `${id}:${(userData.daken as Dakraster).hoog.length}`).join();
  }
  /** Het antwoord is er over `duur` beelden en moet dan ongeveer even lang mee: mik op het midden daarvan. */
  function begin(ik: THREE.Vector3) {
    beelden = 0;
    werk = zoekUit(groep, tegels, vaart.multiplyScalar(duur * 1.5).clampLength(0, VOORUIT_M).add(ik).clone());
  }
  return {
    /** Voor elk beeld, voordat je naar vakken vraagt. Geeft terug of er nog werk ligt. */
    kijk(ik: THREE.Vector3): boolean {
      const sprong = !(vaart.subVectors(ik, vorige).length() < SPRONG_M);
      vorige.copy(ik);
      if (sprong || ik.y <= 0) {
        [werk, antwoord, geldig] = [null, null, false];
        return ik.y > 0 && sprong;
      }
      const vorigeTegels = welke;
      kijkTegels();
      if (welke !== vorigeTegels) werk = null;
      const nodig = () => !antwoord || welke !== antwoord.welke || ik.distanceTo(antwoord.midden) > MERKBAAR_M;
      if (!werk && nodig()) begin(ik);
      if (werk) beelden++;
      for (let hap = hoeveelHapjes(); werk && hap > 0; hap--) {
        const stap = werk.next();
        if (stap.done) [antwoord, werk, duur] = [{ ...stap.value, welke }, null, beelden];
      }
      geldig = !!antwoord && antwoord.welke === welke && Math.hypot(ik.x - antwoord.midden.x, ik.z - antwoord.midden.z) < SPELING_M
        && Math.abs(ik.y - antwoord.midden.y) < OMHOOG_M;
      return !!werk || nodig();
    },
    gaatSchuil: (ding: THREE.Object3D): boolean => geldig && antwoord!.schuil.has(ding),
  };
}
