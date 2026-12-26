import * as THREE from 'three';
import { BOT, BOVENARM, ONDERARM, plekOpArm } from '../../vorm/skelet';
import { glij } from '../../vorm/veld';
import { B, BOTMAAT, rust } from '../gewrichten';
import { slokUit } from './drinken';
import { KNEEP } from './fluit';
import { HUID, sluitOm, type Vingers } from './vingers';

/** Hoe iemand iets vasthoudt: met de hand eromheen, hangend aan een hengsel, of als een schaaltje op de open hand. */
export type Draagwijze = 'vast' | 'hangt' | 'schaal';

/** Waar het midden van een ding in de hand zit: tot de huid en dan de halve dikte, langs de vingers en naar de duim toe. */
export interface Greep {
  huid: number;
  /** In echte meters, want een ding groeit niet mee met wie het vasthoudt. */
  diep: number;
  langs: number;
  duim: number;
}

/** Zo dun en zo klein is een kaartje of bonnetje: dat zit tussen duim en wijsvinger, en steekt er voor de rest uit. */
const [PAPIER_M, KLEIN_M, KNIJPT_M] = [0.008, 0.2, 0.018];
const KNIJP = sluitOm({ x: KNEEP.af, y: KNEEP.langs, diep: 0.002, breed: 0.0105 });

/** Hoger dan dit houd je niet met je hand eromheen vast. */
const HANGT_VANAF_M = 0.34;
/** Breder dan dit past niet in een hand: dan pak je het bij de rand, met de duim ervoor en de vingers erachter. */
const RAND_VANAF_M = 0.095;
/** Zo lang glijdt een ding van waar het lag naar de hand. */
const PAKTIJD_S = 0.18;
/** Waar het ding in de hand ligt, vanaf de pols; een hengsel ligt in de bocht van de vingers. */
const IN_DE_PALM = 0.082;
const IN_DE_VINGERS = 0.104;
const HENGSEL = 0.008;

const doos = new THREE.Box3();
const [as0, as1, as2] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const plek = new THREE.Vector3();
const stand = new THREE.Matrix4();
const draai = new THREE.Quaternion();

/** Draait het ding zo dat de langste kant langs de duim ligt en de smalste kant in de palm. */
function kiesGreep({ x, y, z }: THREE.Vector3, schaal: boolean) {
  const lang = Math.max(x, z) > y * 1.25;
  // Liggend, zoals een stokbroodje: de lange kant omhoog. Anders staat het gewoon rechtop.
  const assen = !lang && !schaal ? (['x', 'y', 'z'] as const) : x > z && !schaal ? (['y', 'x', 'z'] as const) : (['x', 'z', 'y'] as const);
  const maat = { x, y, z };
  const [a, op, c] = assen;
  const smalEerst = !schaal && maat[a] <= maat[c] === Math.max(maat[a], maat[c]) <= RAND_VANAF_M;
  const [diep, breed] = smalEerst ? [a, c] : [c, a];
  /** Welke as van het ding van de palm af wijst, langs de duim en langs de vingers. */
  const kolommen = new THREE.Matrix4();
  const as = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  // De schuine kant van een driehoekig broodje wijst van de hand af, en een schaaltje staat er met zijn bodem op.
  if (diep !== 'x') as[diep].negate();
  const derde = as[diep].clone().cross(as[op]);
  kolommen.makeBasis(as[diep], as[op], derde).transpose();
  return { van: new THREE.Quaternion().setFromRotationMatrix(kolommen), diep: maat[diep] / 2, breed: maat[breed] / 2, op: maat[op] };
}

/** Iets van papier: plat tussen de duim en de wijsvinger, met de lange kant langs de vingers. */
function knijp(ding: THREE.Object3D, maat: THREE.Vector3) {
  const [dun, breed, lang] = (['x', 'y', 'z'] as const).toSorted((a, b) => maat[a] - maat[b]) as ['x', 'y', 'z'];
  const as = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  const vlak = new THREE.Vector3().crossVectors(as[breed], as[lang]);
  const van = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(vlak, as[breed], as[lang]).transpose());
  const greep: Greep = { huid: KNEEP.af, diep: maat[dun] / 2, langs: KNEEP.langs + maat[lang] / 2 - KNIJPT_M, duim: KNEEP.duim };
  const slok = slokUit(maat, maat[breed], { af: greep.diep, langs: greep.langs });
  return { ding, wijze: 'vast' as const, greep, vingers: KNIJP, slok, draaiing: van };
}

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
  ding.position.copy(van);
  ding.quaternion.copy(vanStand);
  const los = { midden, van, vanStand, sinds: lagErgens ? 0 : PAKTIJD_S };
  const [dun, lang] = [Math.min(maat.x, maat.y, maat.z), Math.max(maat.x, maat.y, maat.z)];
  if (!wens && dun < PAPIER_M && lang < KLEIN_M) return { ...knijp(ding, maat), ...los };
  const plat = Math.min(maat.x, maat.z) > RAND_VANAF_M && maat.y > 0.05 && maat.y < 0.1;
  // Een krant is ook hoog, maar die pak je bij de rand.
  const tas = maat.y > HANGT_VANAF_M && Math.min(maat.x, maat.z) > 0.03;
  const wijze = wens ?? (tas ? 'hangt' : plat ? 'schaal' : 'vast');
  if (wijze === 'hangt') midden.y = doos.max.y - HENGSEL;
  const past = kiesGreep(maat, wijze === 'schaal');
  const [diep, breed, y] = wijze === 'hangt' ? [HENGSEL, HENGSEL, IN_DE_VINGERS] : [past.diep, past.breed, IN_DE_PALM];
  const vingers: Vingers = sluitOm({ x: HUID + diep, y, diep, breed });
  const slok = slokUit(maat, past.op, { af: diep, langs: y });
  const greep: Greep = { huid: HUID, diep, langs: y, duim: 0 };
  return { ding, wijze, greep, vingers, slok, draaiing: past.van, ...los };
}
export type Greepding = ReturnType<typeof neemVast>;

const kolom = (uit: THREE.Vector3, b: number, k: number) => uit.set(B[b + k]!, B[b + 4 + k]!, B[b + 8 + k]!).normalize();

/** Legt het ding in de hand; direct nadat het skelet van deze persoon staat. */
export function zetInHand(g: Greepding, links: boolean, hoek: number, schaal: number, sec: number) {
  const { greep } = g;
  const bot = links ? BOT.handL : BOT.handR;
  const b = bot * BOTMAAT;
  const [px, py, pz] = plekOpArm(BOVENARM + ONDERARM + greep.langs);
  const dx = (links ? -1 : 1) * (px - greep.huid - greep.diep / schaal) - rust[bot * 3]!;
  const dy = py - rust[bot * 3 + 1]!;
  const dz = pz - greep.duim - rust[bot * 3 + 2]!;
  if (g.wijze === 'hangt') {
    as0.set(Math.sin(hoek), 0, -Math.cos(hoek));
    as1.set(0, 1, 0);
    as2.set(Math.cos(hoek), 0, Math.sin(hoek));
    draai.setFromRotationMatrix(stand.makeBasis(as0, as1, as2));
  } else {
    // Rechtop als de onderarm naar voren wijst, met de duim boven.
    kolom(as0, b, 0);
    kolom(as1, b, 2).negate();
    kolom(as2, b, 1);
    draai.setFromRotationMatrix(stand.makeBasis(as0, as1, as2)).multiply(g.draaiing);
  }
  plek.copy(g.midden).negate().applyQuaternion(draai);
  plek.x += B[b + 3]! + B[b]! * dx + B[b + 1]! * dy + B[b + 2]! * dz;
  plek.y += B[b + 7]! + B[b + 4]! * dx + B[b + 5]! * dy + B[b + 6]! * dz;
  plek.z += B[b + 11]! + B[b + 8]! * dx + B[b + 9]! * dy + B[b + 10]! * dz;
  g.sinds += sec;
  const deel = glij(0, PAKTIJD_S, g.sinds);
  g.ding.position.lerpVectors(g.van, plek, deel);
  g.ding.quaternion.slerpQuaternions(g.vanStand, draai, deel);
}
