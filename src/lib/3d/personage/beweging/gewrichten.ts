import { AANTAL_BOTTEN, RUST } from '../vorm/skelet';

/** Per bot twaalf getallen: draaiing (rij voor rij) met op plek 3, 7 en 11 waar het draaipunt staat. */
export const BOTMAAT = 12;
export const B = new Float64Array(AANTAL_BOTTEN * BOTMAAT);
export const R = new Float64Array(9);
export const rust = new Float64Array(RUST.flat());

/**
 * Losse kommagetallen als argument kosten bij elke aanroep geheugen, en dat gebeurt hier duizenden keren per beeld.
 * Daarom leggen kleine functies ze in deze vaste lijsten, en leest het rekenwerk ze daaruit.
 */
const om = new Float64Array(3);
const assen = new Float64Array(6);
const naar = new Float64Array(8);

/** R = Rx(a) · Rz(c) · Ry(b): eerst om de eigen as, dan opzij, dan naar voren. */
export function hoeken(a: number, b: number, c: number) {
  om[0] = a;
  om[1] = b;
  om[2] = c;
  zetR();
}

function zetR() {
  const a = om[0]!;
  const b = om[1]!;
  const c = om[2]!;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const cb = Math.cos(b);
  const sb = Math.sin(b);
  const cc = Math.cos(c);
  const sc = Math.sin(c);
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
export function hang(bot: number, ouder: number) {
  const o = ouder * BOTMAAT;
  const b = bot * BOTMAAT;
  const dx = rust[bot * 3]! - rust[ouder * 3]!;
  const dy = rust[bot * 3 + 1]! - rust[ouder * 3 + 1]!;
  const dz = rust[bot * 3 + 2]! - rust[ouder * 3 + 2]!;
  for (let r = 0; r < 12; r += 4) B[b + r + 3] = B[o + r + 3]! + B[o + r]! * dx + B[o + r + 1]! * dy + B[o + r + 2]! * dz;
}

export function draai(bot: number, ouder: number) {
  const o = ouder * BOTMAAT;
  const b = bot * BOTMAAT;
  for (let r = 0; r < 3; r++) {
    const x = B[o + r * 4]!;
    const y = B[o + r * 4 + 1]!;
    const z = B[o + r * 4 + 2]!;
    B[b + r * 4] = x * R[0]! + y * R[3]! + z * R[6]!;
    B[b + r * 4 + 1] = x * R[1]! + y * R[4]! + z * R[7]!;
    B[b + r * 4 + 2] = x * R[2]! + y * R[5]! + z * R[8]!;
  }
}

export function knoop(bot: number, ouder: number, a: number, b: number, c: number) {
  om[0] = a;
  om[1] = b;
  om[2] = c;
  hangGedraaid(bot, ouder);
}

function hangGedraaid(bot: number, ouder: number) {
  hang(bot, ouder);
  zetR();
  draai(bot, ouder);
}

/** Hulpbot tussen twee botten: draait precies half mee. */
export function helft(bot: number, een: number, twee: number) {
  const b = bot * BOTMAAT;
  const p = een * BOTMAAT;
  const q = twee * BOTMAAT;
  let xx = B[p]! + B[q]!;
  let xy = B[p + 4]! + B[q + 4]!;
  let xz = B[p + 8]! + B[q + 8]!;
  let yx = B[p + 1]! + B[q + 1]!;
  let yy = B[p + 5]! + B[q + 5]!;
  let yz = B[p + 9]! + B[q + 9]!;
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
  assen[0] = xx;
  assen[1] = xy;
  assen[2] = xz;
  assen[3] = yx;
  assen[4] = yy;
  assen[5] = yz;
  schrijfAssen(b);
}

function schrijfAssen(b: number) {
  const xx = assen[0]!;
  const xy = assen[1]!;
  const xz = assen[2]!;
  const yx = assen[3]!;
  const yy = assen[4]!;
  const yz = assen[5]!;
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

/** Draait een bot een deel `w` naar de stand `doel`: negen getallen, rij voor rij. Het draaipunt blijft staan. */
export function draaiNaar(bot: number, doel: Float64Array, w: number) {
  const b = bot * BOTMAAT;
  const deel = (r: number, k: number) => (B[b + r * 4 + k]! / maat) * (1 - w) + doel[r * 3 + k]! * w;
  let xx = deel(0, 0);
  let xy = deel(1, 0);
  let xz = deel(2, 0);
  let yx = deel(0, 1);
  let yy = deel(1, 1);
  let yz = deel(2, 1);
  const lx = 1 / Math.sqrt(xx * xx + xy * xy + xz * xz || 1);
  xx *= lx;
  xy *= lx;
  xz *= lx;
  const langs = xx * yx + xy * yy + xz * yz;
  yx -= xx * langs;
  yy -= xy * langs;
  yz -= xz * langs;
  const ly = maat / Math.sqrt(yx * yx + yy * yy + yz * yz || 1);
  schrijf(b, xx * maat, xy * maat, xz * maat, yx * ly, yy * ly, yz * ly);
}

/** Hoe groot deze persoon is; alle assen zijn zo lang. */
export let maat = 1;
export const zetMaat = (schaal: number) => {
  maat = schaal;
};

/**
 * Buigt twee botten zodat het eind op `t` uitkomt. `pool` is de kant waar knie of elleboog heen wijst.
 * Alles in de wereld; onbereikbare plekken krijgen een bijna gestrekt been.
 */
export function reik(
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
  naar[0] = tx;
  naar[1] = ty;
  naar[2] = tz;
  naar[3] = px;
  naar[4] = py;
  naar[5] = pz;
  naar[6] = l1;
  naar[7] = l2;
  buigNaar(boven, onder, buig);
}

function buigNaar(boven: number, onder: number, buig: 1 | -1) {
  const a = boven * BOTMAAT;
  const b = onder * BOTMAAT;
  const sx = B[a + 3]!;
  const sy = B[a + 7]!;
  const sz = B[a + 11]!;
  let dx = naar[0]! - sx;
  let dy = naar[1]! - sy;
  let dz = naar[2]! - sz;
  const ver = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  dx /= ver;
  dy /= ver;
  dz /= ver;
  const k1 = naar[6]! * maat;
  const k2 = naar[7]! * maat;
  const d = Math.min(Math.max(ver, Math.abs(k1 - k2) + 0.02), (k1 + k2) * 0.9995);
  const langs = (k1 * k1 - k2 * k2 + d * d) / (2 * d);
  const uit = Math.sqrt(Math.max(0, k1 * k1 - langs * langs));
  const px = naar[3]!;
  const py = naar[4]!;
  const pz = naar[5]!;
  const mee = px * dx + py * dy + pz * dz;
  let ux = px - dx * mee;
  let uy = py - dy * mee;
  let uz = pz - dz * mee;
  const lu = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1e-6);
  ux *= lu;
  uy *= lu;
  uz *= lu;
  const kx = dx * langs + ux * uit;
  const ky = dy * langs + uy * uit;
  const kz = dz * langs + uz * uit;
  // De buigas staat haaks op het vlak van het been.
  const ax = (dy * uz - dz * uy) * buig * maat;
  const ay = (dz * ux - dx * uz) * buig * maat;
  const az = (dx * uy - dy * ux) * buig * maat;
  const f1 = -maat / k1;
  schrijf(a, ax, ay, az, kx * f1, ky * f1, kz * f1);
  B[b + 3] = sx + kx;
  B[b + 7] = sy + ky;
  B[b + 11] = sz + kz;
  const f2 = -maat / k2;
  schrijf(b, ax, ay, az, (dx * d - kx) * f2, (dy * d - ky) * f2, (dz * d - kz) * f2);
}
