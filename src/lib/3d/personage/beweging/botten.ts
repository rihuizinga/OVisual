import { AANTAL_BOTTEN, ARMHOEK, BOT, BOVENARM, BOVENBEEN, FLUITPLEK, HEUP, ONDERARM, ONDERBEEN } from '../vorm/skelet';
import { glij, meng, type V3 } from '../vorm/veld';
import { B, BOTMAAT, draai, hang, helft, hoeken, knoop, maat, R, reik, rust, zetMaat } from './gewrichten';
import { POSE, VOET, type Pose } from './pose';
import { VERDEEL } from './vingers';

export const plek = new Float64Array(3);
/** Van lijf naar wereld. */
export function naarWereld(x: number, y: number, z: number) {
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
  const b = BOT.hoofd * BOTMAAT;
  for (let r = 0; r < 12; r += 4) for (let k = 0; k < 3; k++) B[b + r + k]! *= hoofdmaat;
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
  // Vingers buigen naar de handpalm, dus naar het lijf toe.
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
  hoeken(p[voet + VOET.kantel]!, uit, 0);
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
export function reikMetHand(p: Pose, links: boolean, x: number, y: number, z: number, w: number) {
  if (w <= 0) return;
  naarWereld(x, y, z);
  reikNaarPlek(p, links, w);
}

/** `pool` is de kant waar de elleboog heen wijst. */
export function reikNaarPlek(p: Pose, links: boolean, w: number, pool: V3 = [0.35, -0.3, 1]) {
  const [eerste, arm, kant] = links ? [BOT.schouderL, POSE.armL, -1 as const] : [BOT.schouderR, POSE.armR, 1 as const];
  const hand = (eerste + 4) * BOTMAAT;
  const tx = meng(B[hand + 3]!, plek[0]!, w);
  const ty = meng(B[hand + 7]!, plek[1]!, w);
  const tz = meng(B[hand + 11]!, plek[2]!, w);
  const px = kant * pool[0];
  const pz = pool[2];
  reik(eerste + 1, eerste + 3, BOVENARM, ONDERARM, tx, ty, tz, W[0]! * px + W[2]! * pz, pool[1], W[8]! * px + W[10]! * pz, -1);
  zetArmrust((eerste + 1) * BOTMAAT, kant * ARMHOEK);
  zetArmrust((eerste + 3) * BOTMAAT, kant * ARMHOEK);
  werkArmAf(p, arm, eerste, kant);
}

const Q = new Float64Array(12);
/** Waar het mondstuk van de fluit tussen de lippen zit. */
const LIPPEN: V3 = [0, 1.5875, -0.1];

/**
 * De fluit hangt aan de borst; van 0 tot 0,5 pakt de rechterhand hem, en van 0,5 tot 1 gaan ze samen naar de mond.
 * Het bot van de fluit rekent vanaf de rusthouding, zodat het koord er vloeiend naartoe loopt.
 */
export function zetFluit(p: Pose, w: number) {
  const borst = BOT.borst;
  const hoofd = BOT.hoofd;
  const uit = BOT.stok * BOTMAAT;
  const op = glij(0.4, 1, w);
  for (let r = 0; r < 12; r += 4) {
    const b = borst * BOTMAAT + r;
    const h = hoofd * BOTMAAT + r;
    let hier = B[b + 3]!;
    let daar = B[h + 3]!;
    for (let k = 0; k < 3; k++) {
      hier += B[b + k]! * (FLUITPLEK[k]! - rust[borst * 3 + k]!);
      daar += B[h + k]! * (LIPPEN[k]! - rust[hoofd * 3 + k]!);
      Q[r + k] = B[b + k]!;
    }
    // Draaipunt is het mondstuk; aan de mond kantelt de fluit van omhoog naar achteren.
    const y = B[h + 1]!;
    const z = B[h + 2]!;
    B[uit + r] = Q[r]!;
    B[uit + r + 1] = meng(Q[r + 1]!, z, op);
    B[uit + r + 2] = meng(Q[r + 2]!, -y, op);
    Q[r + 3] = meng(hier, daar, op);
    B[uit + r + 3] = Q[r + 3]! - B[uit + r]! * FLUITPLEK[0] - B[uit + r + 1]! * FLUITPLEK[1] - B[uit + r + 2]! * FLUITPLEK[2];
  }
  if (w <= 0) return;
  // Vingertoppen op het klankhuis; de pols blijft rechts eronder.
  const vx = meng(0.085, 0.074, op);
  const vy = meng(-0.06, -0.07, op);
  const vz = meng(-0.02, -0.04, op);
  for (let r = 0; r < 3; r++) plek[r] = Q[r * 4 + 3]! + W[r * 4]! * vx + W[r * 4 + 1]! * vy + W[r * 4 + 2]! * vz;
  reikNaarPlek(p, false, glij(0, 0.45, w), [0.9, -0.75, 0.05]);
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
