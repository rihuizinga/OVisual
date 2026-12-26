import { AANTAL_BOTTEN, ARMHOEK, BOT, BOVENARM, BOVENBEEN, HEUP, ONDERARM, ONDERBEEN, RUST } from '../vorm/skelet';
import { meng } from '../vorm/veld';
import { POSE, VOET, type Pose } from './pose';

/** Per bot twaalf getallen: draaiing (rij voor rij) met op plek 3, 7 en 11 waar het draaipunt staat. */
export const BOTMAAT = 12;
const B = new Float64Array(AANTAL_BOTTEN * BOTMAAT);
const R = new Float64Array(9);
const rust = new Float64Array(RUST.flat());

/** R = Rx(a) · Rz(c) · Ry(b): eerst om de eigen as, dan opzij, dan naar voren. */
function hoeken(a: number, b: number, c: number) {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  R[0] = cc * cb;
  R[1] = -sc;
  R[2] = cc * sb;
  R[3] = ca * sc * cb + sa * sb;
  R[4] = ca * cc;
  R[5] = ca * sc * sb - sa * cb;
  R[6] = sa * sc * cb - ca * sb;
  R[7] = sa * cc;
  R[8] = sa * sc * sb + ca * cb;
}

/** Zet het draaipunt van een bot, vast aan zijn ouder. */
function hang(bot: number, ouder: number) {
  const [o, b] = [ouder * BOTMAAT, bot * BOTMAAT];
  const dx = rust[bot * 3]! - rust[ouder * 3]!;
  const dy = rust[bot * 3 + 1]! - rust[ouder * 3 + 1]!;
  const dz = rust[bot * 3 + 2]! - rust[ouder * 3 + 2]!;
  for (let r = 0; r < 12; r += 4) B[b + r + 3] = B[o + r + 3]! + B[o + r]! * dx + B[o + r + 1]! * dy + B[o + r + 2]! * dz;
}

function draai(bot: number, ouder: number) {
  const [o, b] = [ouder * BOTMAAT, bot * BOTMAAT];
  for (let r = 0; r < 3; r++) {
    const [x, y, z] = [B[o + r * 4]!, B[o + r * 4 + 1]!, B[o + r * 4 + 2]!];
    B[b + r * 4] = x * R[0]! + y * R[3]! + z * R[6]!;
    B[b + r * 4 + 1] = x * R[1]! + y * R[4]! + z * R[7]!;
    B[b + r * 4 + 2] = x * R[2]! + y * R[5]! + z * R[8]!;
  }
}

function knoop(bot: number, ouder: number, a: number, b: number, c: number) {
  hang(bot, ouder);
  hoeken(a, b, c);
  draai(bot, ouder);
}

/** Hulpbot tussen twee botten: draait precies half mee. */
function helft(bot: number, een: number, twee: number) {
  const [b, p, q] = [bot * BOTMAAT, een * BOTMAAT, twee * BOTMAAT];
  let [xx, xy, xz] = [B[p]! + B[q]!, B[p + 4]! + B[q + 4]!, B[p + 8]! + B[q + 8]!];
  let [yx, yy, yz] = [B[p + 1]! + B[q + 1]!, B[p + 5]! + B[q + 5]!, B[p + 9]! + B[q + 9]!];
  const lx = (maat * 1) / Math.sqrt(xx * xx + xy * xy + xz * xz || 1);
  xx *= lx;
  xy *= lx;
  xz *= lx;
  const langs = (xx * yx + xy * yy + xz * yz) / (maat * maat);
  yx -= xx * langs;
  yy -= xy * langs;
  yz -= xz * langs;
  const ly = maat / Math.sqrt(yx * yx + yy * yy + yz * yz || 1);
  yx *= ly;
  yy *= ly;
  yz *= ly;
  schrijf(b, xx, xy, xz, yx, yy, yz);
}

/** Schrijft x- en y-as; de z-as volgt daaruit. Assen zijn `maat` lang. */
function schrijf(b: number, xx: number, xy: number, xz: number, yx: number, yy: number, yz: number) {
  B[b] = xx;
  B[b + 4] = xy;
  B[b + 8] = xz;
  B[b + 1] = yx;
  B[b + 5] = yy;
  B[b + 9] = yz;
  B[b + 2] = (xy * yz - xz * yy) / maat;
  B[b + 6] = (xz * yx - xx * yz) / maat;
  B[b + 10] = (xx * yy - xy * yx) / maat;
}

let maat = 1;

/**
 * Buigt twee botten zodat het eind op `t` uitkomt. `pool` is de kant waar knie of elleboog heen wijst.
 * Alles in de wereld; onbereikbare plekken krijgen een bijna gestrekt been.
 */
function reik(
  boven: number,
  onder: number,
  l1: number,
  l2: number,
  tx: number,
  ty: number,
  tz: number,
  px: number,
  py: number,
  pz: number,
  buig: 1 | -1,
) {
  const [a, b] = [boven * BOTMAAT, onder * BOTMAAT];
  const [sx, sy, sz] = [B[a + 3]!, B[a + 7]!, B[a + 11]!];
  let [dx, dy, dz] = [tx - sx, ty - sy, tz - sz];
  const ver = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  dx /= ver;
  dy /= ver;
  dz /= ver;
  const [k1, k2] = [l1 * maat, l2 * maat];
  const d = Math.min(Math.max(ver, Math.abs(k1 - k2) + 0.02), (k1 + k2) * 0.9995);
  const langs = (k1 * k1 - k2 * k2 + d * d) / (2 * d);
  const uit = Math.sqrt(Math.max(0, k1 * k1 - langs * langs));
  const mee = px * dx + py * dy + pz * dz;
  let [ux, uy, uz] = [px - dx * mee, py - dy * mee, pz - dz * mee];
  const lu = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1e-6);
  ux *= lu;
  uy *= lu;
  uz *= lu;
  const [kx, ky, kz] = [dx * langs + ux * uit, dy * langs + uy * uit, dz * langs + uz * uit];
  // De buigas staat haaks op het vlak van het been.
  const [ax, ay, az] = [(dy * uz - dz * uy) * buig * maat, (dz * ux - dx * uz) * buig * maat, (dx * uy - dy * ux) * buig * maat];
  const f1 = -maat / k1;
  schrijf(a, ax, ay, az, kx * f1, ky * f1, kz * f1);
  B[b + 3] = sx + kx;
  B[b + 7] = sy + ky;
  B[b + 11] = sz + kz;
  const f2 = -maat / k2;
  schrijf(b, ax, ay, az, (dx * d - kx) * f2, (dy * d - ky) * f2, (dz * d - kz) * f2);
}

const plek = new Float64Array(3);
/** Van lijf naar wereld. */
function naarWereld(x: number, y: number, z: number) {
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
  maat = schaal;
  const [c, s, ck, sk] = [Math.cos(hoek), Math.sin(hoek), Math.cos(p[POSE.kantel]!), Math.sin(p[POSE.kantel]!)];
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
    const [x, y, z] = [W[r * 4]!, W[r * 4 + 1]!, W[r * 4 + 2]!];
    B[r * 4] = x * R[0]! + y * R[3]! + z * R[6]!;
    B[r * 4 + 1] = x * R[1]! + y * R[4]! + z * R[7]!;
    B[r * 4 + 2] = x * R[2]! + y * R[5]! + z * R[8]!;
    B[r * 4 + 3] = plek[r]!;
  }
  const [buig, om, rol] = [p[POSE.rugBuig]!, p[POSE.rugDraai]!, p[POSE.rugRol]!];
  knoop(BOT.buik, BOT.bekken, buig * 0.5, om * 0.45, rol * 0.5);
  knoop(BOT.borst, BOT.buik, buig * 0.5, om * 0.55, rol * 0.5);
  const [knik, kijk, scheef] = [p[POSE.hoofdKnik]!, p[POSE.hoofdDraai]!, p[POSE.hoofdRol]!];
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
  knoop(eerste + 5, eerste + 4, 0, 0, -kant * p[arm + 7]!);
}

function zetBeen(p: Pose, voet: number, eerste: number, kant: 1 | -1) {
  hang(eerste + 1, BOT.bekken);
  naarWereld(kant * HEUP[0] + p[voet]!, p[voet + VOET.y]!, p[voet + VOET.z]!);
  const uit = -kant * p[voet + VOET.draai]!;
  const [px, py, pz] = [-Math.sin(uit), 0.15, -Math.cos(uit)];
  const [wx, wy, wz] = [
    W[0]! * px + W[1]! * py + W[2]! * pz,
    W[4]! * px + W[5]! * py + W[6]! * pz,
    W[8]! * px + W[9]! * py + W[10]! * pz,
  ];
  reik(eerste + 1, eerste + 3, BOVENBEEN, ONDERBEEN, plek[0]!, plek[1]!, plek[2]!, wx / maat, wy / maat, wz / maat, 1);
  hang(eerste, BOT.bekken);
  helft(eerste, BOT.bekken, eerste + 1);
  hang(eerste + 2, eerste + 1);
  helft(eerste + 2, eerste + 1, eerste + 3);
  hang(eerste + 4, eerste + 3);
  hoeken(p[voet + VOET.kantel]!, uit, 0);
  const b = (eerste + 4) * BOTMAAT;
  for (let r = 0; r < 3; r++) {
    const [x, y, z] = [W[r * 4]!, W[r * 4 + 1]!, W[r * 4 + 2]!];
    for (let k = 0; k < 3; k++) B[b + r * 4 + k] = x * R[k]! + y * R[3 + k]! + z * R[6 + k]!;
  }
  knoop(eerste + 5, eerste + 4, p[voet + VOET.teen]!, 0, 0);
}

/** Hand op een vaste plek in het lijf, zoals het handvat van een koffer. */
export function reikMetHand(p: Pose, links: boolean, x: number, y: number, z: number, w: number) {
  if (w <= 0) return;
  const [eerste, arm, kant] = links ? [BOT.schouderL, POSE.armL, -1 as const] : [BOT.schouderR, POSE.armR, 1 as const];
  const hand = (eerste + 4) * BOTMAAT;
  naarWereld(x, y, z);
  const tx = meng(B[hand + 3]!, plek[0]!, w);
  const ty = meng(B[hand + 7]!, plek[1]!, w);
  const tz = meng(B[hand + 11]!, plek[2]!, w);
  const [px, pz] = [kant * 0.35, 1];
  reik(eerste + 1, eerste + 3, BOVENARM, ONDERARM, tx, ty, tz, W[0]! * px + W[2]! * pz, -0.3, W[8]! * px + W[10]! * pz, -1);
  zetArmrust((eerste + 1) * BOTMAAT, kant * ARMHOEK);
  zetArmrust((eerste + 3) * BOTMAAT, kant * ARMHOEK);
  werkArmAf(p, arm, eerste, kant);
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

/** Los voorwerp: draaipunt in het lijf, voorover gekanteld en opzij gekanteld. */
export function zetVoorwerp(bot: number, x: number, y: number, z: number, kantel: number, zij: number) {
  naarWereld(x, y, z);
  hoeken(kantel, 0, zij);
  const b = bot * BOTMAAT;
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 3; k++) B[b + r * 4 + k] = W[r * 4]! * R[k]! + W[r * 4 + 1]! * R[3 + k]! + W[r * 4 + 2]! * R[6 + k]!;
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
    const [b, rx, ry, rz] = [i * BOTMAAT, rust[i * 3]!, rust[i * 3 + 1]!, rust[i * 3 + 2]!];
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
  const [dx, dy, dz] = [x - rust[bot * 3]!, y - rust[bot * 3 + 1]!, z - rust[bot * 3 + 2]!];
  const as = (r: number) => B[b + r + 3]! + B[b + r]! * dx + B[b + r + 1]! * dy + B[b + r + 2]! * dz;
  return [as(0), as(4), as(8)];
}
