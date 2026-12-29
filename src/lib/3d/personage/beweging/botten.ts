import { AANTAL_BOTTEN, ARMHOEK, BOT, BOVENARM, BOVENBEEN, HEUP, ONDERARM, ONDERBEEN } from '../vorm/skelet';
import { meng, type V3 } from '../vorm/veld';
import { B, BOTMAAT, draai, draaiNaar, hang, helft, hoeken, knoop, maat, R, reik, rust, zetMaat } from './gewrichten';
import { POSE, VOET, type Pose } from './pose';
import { VERDEEL } from './hand/vingers';

export const plek = new Float64Array(3);
/** Van lijf naar wereld. */
export function naarWereld(x: number, y: number, z: number) {
  punt[0] = x;
  punt[1] = y;
  punt[2] = z;
  puntNaarWereld();
}
const punt = new Float64Array(3);
function puntNaarWereld() {
  const x = punt[0]!;
  const y = punt[1]!;
  const z = punt[2]!;
  for (let r = 0; r < 3; r++) plek[r] = W[r * 4]! * x + W[r * 4 + 1]! * y + W[r * 4 + 2]! * z + W[r * 4 + 3]!;
}
const W = new Float64Array(12);

export interface Lijfplek {
  x: number;
  y: number;
  z: number;
  hoek: number;
  schaal: number;
  hoofd: number;
}

/** Staan of vliegen: draait het hele lijf om de heupen. */
function zetWereld(p: Pose, { x, y, z, hoek, schaal }: Lijfplek) {
  zetMaat(schaal);
  const c = Math.cos(hoek);
  const s = Math.sin(hoek);
  const ck = Math.cos(p[POSE.kantel]!);
  const sk = Math.sin(p[POSE.kantel]!);
  W[0] = c * schaal;
  W[1] = -s * sk * schaal;
  W[2] = -s * ck * schaal;
  W[4] = 0;
  W[5] = ck * schaal;
  W[6] = -sk * schaal;
  W[8] = s * schaal;
  W[9] = c * sk * schaal;
  W[10] = c * ck * schaal;
  const h = HEUP[1];
  W[3] = x - W[1]! * h;
  W[7] = y + (h + p[POSE.til]!) * schaal - W[5]! * h;
  W[11] = z - W[9]! * h;
}

/** Een hoofd dat zo klein is, hoort niet in beeld. */
const ZONDER = 0.01;

function krimp(bot: number, factor: number) {
  const b = bot * BOTMAAT;
  for (let r = 0; r < 12; r += 4) for (let k = 0; k < 3; k++) B[b + r + k]! *= factor;
}

function zetRomp(p: Pose, hoofdmaat: number) {
  naarWereld(rust[0]! + p[POSE.bekkenX]!, rust[1]! + p[POSE.bekkenY]!, rust[2]! + p[POSE.bekkenZ]!);
  hoeken(p[POSE.bekkenKantel]!, p[POSE.bekkenDraai]!, p[POSE.bekkenRol]!);
  for (let r = 0; r < 3; r++) {
    const x = W[r * 4]!;
    const y = W[r * 4 + 1]!;
    const z = W[r * 4 + 2]!;
    B[r * 4] = x * R[0]! + y * R[3]! + z * R[6]!;
    B[r * 4 + 1] = x * R[1]! + y * R[4]! + z * R[7]!;
    B[r * 4 + 2] = x * R[2]! + y * R[5]! + z * R[8]!;
    B[r * 4 + 3] = plek[r]!;
  }
  const buig = p[POSE.rugBuig]!;
  const om = p[POSE.rugDraai]!;
  const rol = p[POSE.rugRol]!;
  knoop(BOT.buik, BOT.bekken, buig * 0.5, om * 0.45, rol * 0.5);
  knoop(BOT.borst, BOT.buik, buig * 0.5, om * 0.55, rol * 0.5);
  const knik = p[POSE.hoofdKnik]!;
  const kijk = p[POSE.hoofdDraai]!;
  const scheef = p[POSE.hoofdRol]!;
  knoop(BOT.nek, BOT.borst, knik * 0.45, kijk * 0.4, scheef * 0.5);
  knoop(BOT.hoofd, BOT.nek, knik * 0.55, kijk * 0.6, scheef * 0.5);
  krimp(BOT.hoofd, hoofdmaat);
  // Zonder hoofd ook geen hals: van bovenaf kijk je daar anders bovenop.
  if (hoofdmaat < ZONDER) krimp(BOT.nek, hoofdmaat);
}

function zetArm(p: Pose, arm: number, eerste: number, kant: 1 | -1) {
  const boven = eerste + 1;
  hang(boven, BOT.borst);
  B[boven * BOTMAAT + 7]! += p[POSE.schouders]! * maat;
  hoeken(p[arm]!, kant * p[arm + 2]!, kant * p[arm + 1]!);
  draai(boven, BOT.borst);
  knoop(eerste + 3, boven, p[arm + 3]!, 0, 0);
  werkArmAf(p, arm, eerste, kant);
}

function werkArmAf(p: Pose, arm: number, eerste: number, kant: 1 | -1) {
  hang(eerste, BOT.borst);
  helft(eerste, BOT.borst, eerste + 1);
  hang(eerste + 2, eerste + 1);
  helft(eerste + 2, eerste + 1, eerste + 3);
  knoop(eerste + 4, eerste + 3, p[arm + 5]!, kant * p[arm + 4]!, kant * p[arm + 6]!);
  zetVingerbotten(p, arm, eerste, kant);
}

/** Vingers buigen naar de handpalm, dus naar het lijf toe. */
export function zetVingerbotten(p: Pose, arm: number, eerste: number, kant: 1 | -1) {
  const links = kant < 0;
  const dicht = p[arm + 7]!;
  const top = p[links ? POSE.topL : POSE.topR]! + dicht * VERDEEL.toppen;
  const duim = p[links ? POSE.duimL : POSE.duimR]! + Math.max(0, dicht - 0.5) * VERDEEL.duim;
  knoop(eerste + 5, eerste + 4, 0, 0, -kant * dicht * VERDEEL.knokkels);
  knoop(links ? BOT.vingertopL : BOT.vingertopR, eerste + 5, 0, 0, -kant * top);
  knoop(links ? BOT.duimL : BOT.duimR, eerste + 4, 0, 0, -kant * duim);
}

function zetBeen(p: Pose, voet: number, eerste: number, kant: 1 | -1) {
  hang(eerste + 1, BOT.bekken);
  naarWereld(kant * HEUP[0] + p[voet]!, p[voet + VOET.y]!, p[voet + VOET.z]!);
  const uit = -kant * p[voet + VOET.draai]!;
  const px = -Math.sin(uit);
  const py = 0.15;
  const pz = -Math.cos(uit);
  const wx = W[0]! * px + W[1]! * py + W[2]! * pz;
  const wy = W[4]! * px + W[5]! * py + W[6]! * pz;
  const wz = W[8]! * px + W[9]! * py + W[10]! * pz;
  reik(eerste + 1, eerste + 3, BOVENBEEN, ONDERBEEN, plek[0]!, plek[1]!, plek[2]!, wx / maat, wy / maat, wz / maat, 1);
  hang(eerste, BOT.bekken);
  helft(eerste, BOT.bekken, eerste + 1);
  hang(eerste + 2, eerste + 1);
  helft(eerste + 2, eerste + 1, eerste + 3);
  hang(eerste + 4, eerste + 3);
  hoeken(p[voet + VOET.kantel]!, uit, p[kant < 0 ? POSE.rolL : POSE.rolR]!);
  const b = (eerste + 4) * BOTMAAT;
  for (let r = 0; r < 3; r++) {
    const x = W[r * 4]!;
    const y = W[r * 4 + 1]!;
    const z = W[r * 4 + 2]!;
    for (let k = 0; k < 3; k++) B[b + r * 4 + k] = x * R[k]! + y * R[3 + k]! + z * R[6 + k]!;
  }
  knoop(eerste + 5, eerste + 4, p[voet + VOET.teen]!, 0, 0);
}

/** Hand op een vaste plek in het lijf, zoals het handvat van een koffer. */
export function reikMetHand(p: Pose, links: boolean, x: number, y: number, z: number, w: number, pool?: V3) {
  if (w <= 0) return;
  naarWereld(x, y, z);
  reikNaarPlek(p, links, w, pool);
}

const handWas = new Float64Array(9);
const [pool3, plek3] = [new Float64Array(3), new Float64Array(3)];

/** Kant van de elleboog: van hoe hij nu staat geleidelijk naar `pool`, anders klapt hij om zodra iemand begint te reiken. */
function kiesElleboog(eerste: number, kant: 1 | -1, pool: V3, w: number) {
  const [schouder, elleboog, hand] = [(eerste + 1) * BOTMAAT, (eerste + 3) * BOTMAAT, (eerste + 4) * BOTMAAT];
  let [nu, straks] = [0, 0];
  for (let r = 0; r < 3; r++) {
    const doel = r === 1 ? pool[1] : (W[r * 4]! * kant * pool[0] + W[r * 4 + 2]! * pool[2]) / maat;
    const hier = B[elleboog + r * 4 + 3]! - (B[schouder + r * 4 + 3]! + B[hand + r * 4 + 3]!) / 2;
    plek3[r] = hier;
    pool3[r] = doel;
    nu += hier * hier;
    straks += doel * doel;
  }
  const [a, b] = [(1 - w) / Math.sqrt(nu || 1), w / Math.sqrt(straks || 1)];
  for (let r = 0; r < 3; r++) pool3[r] = plek3[r]! * a + pool3[r]! * b;
}

/** `pool` is de kant waar de elleboog heen wijst. */
export function reikNaarPlek(p: Pose, links: boolean, w: number, pool: V3 = [0.35, -0.3, 1]) {
  const [eerste, arm, kant] = links ? [BOT.schouderL, POSE.armL, -1 as const] : [BOT.schouderR, POSE.armR, 1 as const];
  const hand = (eerste + 4) * BOTMAAT;
  const tx = meng(B[hand + 3]!, plek[0]!, w);
  const ty = meng(B[hand + 7]!, plek[1]!, w);
  const tz = meng(B[hand + 11]!, plek[2]!, w);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) handWas[r * 3 + k] = B[hand + r * 4 + k]! / maat;
  kiesElleboog(eerste, kant, pool, w);
  reik(eerste + 1, eerste + 3, BOVENARM, ONDERARM, tx, ty, tz, pool3[0]!, pool3[1]!, pool3[2]!, -1);
  zetArmrust((eerste + 1) * BOTMAAT, kant * ARMHOEK);
  zetArmrust((eerste + 3) * BOTMAAT, kant * ARMHOEK);
  werkArmAf(p, arm, eerste, kant);
  if (w >= 1) return;
  draaiNaar(eerste + 4, handWas, 1 - w);
  zetVingerbotten(p, arm, eerste, kant);
}

/** De arm hangt in rust al iets opzij; dat halen we van de gevonden stand af. */
function zetArmrust(b: number, hoek: number) {
  const c = Math.cos(hoek);
  const s = Math.sin(hoek);
  for (let r = b; r < b + 12; r += 4) {
    const x = B[r]!;
    const y = B[r + 1]!;
    B[r] = x * c - y * s;
    B[r + 1] = x * s + y * c;
  }
}

/** Los voorwerp: draaipunt in het lijf, voorover gekanteld en opzij gekanteld. Met `groot` 0 is het weg. */
export function zetVoorwerp(bot: number, x: number, y: number, z: number, kantel: number, zij: number, groot = 1) {
  naarWereld(x, y, z);
  hoeken(kantel, 0, zij);
  const b = bot * BOTMAAT;
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) B[b + r * 4 + k] = (W[r * 4]! * R[k]! + W[r * 4 + 1]! * R[3 + k]! + W[r * 4 + 2]! * R[6 + k]!) * groot;
    B[b + r * 4 + 3] = plek[r]!;
  }
}

export function zetBotten(p: Pose, lijf: Lijfplek) {
  zetWereld(p, lijf);
  zetRomp(p, lijf.hoofd);
  zetArm(p, POSE.armL, BOT.schouderL, -1);
  zetArm(p, POSE.armR, BOT.schouderR, 1);
  zetBeen(p, POSE.voetL, BOT.heupL, -1);
  zetBeen(p, POSE.voetR, BOT.heupR, 1);
}

/** Schrijft de botten zo dat een hoek in rusthouding meteen op zijn plek komt. */
export function schrijfBotten(uit: Float32Array, begin: number) {
  for (let i = 0; i < AANTAL_BOTTEN; i++) {
    const b = i * BOTMAAT;
    const rx = rust[i * 3]!;
    const ry = rust[i * 3 + 1]!;
    const rz = rust[i * 3 + 2]!;
    for (let r = b; r < b + 12; r += 4) {
      uit[begin + r] = B[r]!;
      uit[begin + r + 1] = B[r + 1]!;
      uit[begin + r + 2] = B[r + 2]!;
      uit[begin + r + 3] = B[r + 3]! - B[r]! * rx - B[r + 1]! * ry - B[r + 2]! * rz;
    }
  }
}

/** Plek in de wereld van een punt dat in rust op (x, y, z) zit. Voor tests en voor wat iemand vasthoudt. */
export function plekVan(bot: number, x: number, y: number, z: number): [number, number, number] {
  const b = bot * BOTMAAT;
  const dx = x - rust[bot * 3]!;
  const dy = y - rust[bot * 3 + 1]!;
  const dz = z - rust[bot * 3 + 2]!;
  const as = (r: number) => B[b + r + 3]! + B[b + r]! * dx + B[b + r + 1]! * dy + B[b + r + 2]! * dz;
  return [as(0), as(4), as(8)];
}
