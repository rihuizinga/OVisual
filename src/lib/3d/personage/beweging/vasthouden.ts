import * as THREE from 'three';
import { BOT, BOVENARM, ONDERARM, plekOpArm } from '../vorm/skelet';
import { glij } from '../vorm/veld';
import { B, BOTMAAT, rust } from './gewrichten';

/** Hoe iemand iets vasthoudt: met de hand eromheen, of hangend aan een hengsel. */
export type Draagwijze = 'vast' | 'hangt';

/** Hoger dan dit houd je niet met je hand eromheen vast. */
const HANGT_VANAF_M = 0.34;
/** Zo lang glijdt een ding van waar het lag naar de hand. */
const PAKTIJD_S = 0.18;
const PALM = plekOpArm(BOVENARM + ONDERARM + 0.08);
/** Van het midden van de hand tot de huid van de palm. */
const HUID = 0.013;

const doos = new THREE.Box3();
const [as0, as1, as2] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const plek = new THREE.Vector3();
const stand = new THREE.Matrix4();
const draai = new THREE.Quaternion();

/** Meet het ding op en hangt het in `groep`, op de plek waar het nu in de wereld is. */
export function neemVast(ding: THREE.Object3D, groep: THREE.Object3D, wens?: Draagwijze) {
  const lagErgens = ding.parent !== null;
  groep.attach(ding);
  const [van, vanStand] = [ding.position.clone(), ding.quaternion.clone()];
  ding.position.set(0, 0, 0);
  ding.quaternion.identity();
  ding.updateMatrixWorld(true);
  doos.setFromObject(ding);
  const maat = doos.getSize(new THREE.Vector3());
  const midden = doos.getCenter(new THREE.Vector3());
  const wijze = wens ?? (maat.y > HANGT_VANAF_M ? 'hangt' : 'vast');
  if (wijze === 'hangt') midden.y = doos.max.y - 0.015;
  ding.position.copy(van);
  ding.quaternion.copy(vanStand);
  /** De smalste kant gaat in de hand. */
  const dwars = maat.z < maat.x;
  return { ding, wijze, half: Math.min(maat.x, maat.z) / 2, dwars, midden, van, vanStand, sinds: lagErgens ? 0 : PAKTIJD_S };
}
export type Greepding = ReturnType<typeof neemVast>;

const kolom = (uit: THREE.Vector3, b: number, k: number) => uit.set(B[b + k]!, B[b + 4 + k]!, B[b + 8 + k]!).normalize();

/** Legt het ding in de hand; direct nadat het skelet van deze persoon staat. */
export function zetInHand(g: Greepding, links: boolean, hoek: number, schaal: number, sec: number) {
  const bot = links ? BOT.handL : BOT.handR;
  const b = bot * BOTMAAT;
  const kant = links ? -1 : 1;
  const dx = kant * (PALM[0] - HUID - (g.wijze === 'vast' ? g.half / schaal : 0)) - rust[bot * 3]!;
  const dy = PALM[1] - rust[bot * 3 + 1]!;
  const dz = PALM[2] - rust[bot * 3 + 2]!;
  if (g.wijze === 'hangt') {
    as0.set(Math.sin(hoek), 0, -Math.cos(hoek));
    as1.set(0, 1, 0);
    as2.set(Math.cos(hoek), 0, Math.sin(hoek));
  } else {
    // Rechtop als de onderarm naar voren wijst, met de duim boven.
    kolom(as1, b, 2).negate();
    if (g.dwars) {
      kolom(as2, b, 0);
      kolom(as0, b, 1).negate();
    } else {
      kolom(as0, b, 0);
      kolom(as2, b, 1);
    }
  }
  draai.setFromRotationMatrix(stand.makeBasis(as0, as1, as2));
  plek.copy(g.midden).negate().applyQuaternion(draai);
  plek.x += B[b + 3]! + B[b]! * dx + B[b + 1]! * dy + B[b + 2]! * dz;
  plek.y += B[b + 7]! + B[b + 4]! * dx + B[b + 5]! * dy + B[b + 6]! * dz;
  plek.z += B[b + 11]! + B[b + 8]! * dx + B[b + 9]! * dy + B[b + 10]! * dz;
  g.sinds += sec;
  const deel = glij(0, PAKTIJD_S, g.sinds);
  g.ding.position.lerpVectors(g.van, plek, deel);
  g.ding.quaternion.slerpQuaternions(g.vanStand, draai, deel);
}

/** Kromming van de vingers: om iets dikks minder ver dicht. */
export const vingersOm = ({ wijze, half }: Greepding) => (wijze === 'hangt' ? 1.3 : 1.2 - Math.min(0.65, half * 15));
