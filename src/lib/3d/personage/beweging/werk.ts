import type { Gebaar, Plaats, Stand } from '../../wereld/typen';
import type { Gereedschap } from '../uiterlijk';
import type { Tilt } from './hand/drager';
import { glij, meng } from '../vorm/veld';
import type { V3 } from '../vorm/veld';

/**
 * Wat handen en gereedschap nu doen, in het lijf: x naar rechts, y omhoog, -z naar voren. Een plan zegt alleen waar alles
 * heen wil; `volgPlan` laat het er vloeiend heen gaan, ook als iemand halverwege van gedachten verandert.
 */
export const PLAN = {
  handR: 0,
  handL: 4,
  /** Onderkant en bovenkant van wat in de hand zit. */
  punt: 8,
  top: 11,
  zak: 14,
  kar: 15,
  vingerR: 18,
  vingerL: 19,
  maat: 20,
} as const;
export type Plan = Float32Array;

const wil = new Float32Array(PLAN.maat);
const zet3 = (plek: number, x: number, y: number, z: number) => {
  wil[plek] = x;
  wil[plek + 1] = y;
  wil[plek + 2] = z;
};
const hand = (plek: number, x: number, y: number, z: number, w = 1) => {
  zet3(plek, x, y, z);
  wil[plek + 3] = w;
};
/** Gelijkmatig van het ene naar het andere punt. */
const tussen = (plek: number, a: V3, b: V3, t: number) => zet3(plek, meng(a[0], b[0], t), meng(a[1], b[1], t), meng(a[2], b[2], t));

/** Handelingen waarbij iemand naar iets toe reikt. */
const REIKT: Partial<Record<Gebaar, V3>> = {
  drukken: [0.16, 1.15, -0.5],
  pakken: [0.16, 1.05, -0.5],
  weggooien: [0.16, 0.85, -0.5],
  handenwassen: [0, 0.98, -0.42],
  schoonmaken: [0.12, 1.05, -0.5],
};
export const reikt = (gebaar: Gebaar) => gebaar in REIKT;
/** Waar de hand heen gaat als niemand zegt waar het ding zit. */
export function zonderDoel(gebaar: Gebaar, gereedschap: Gereedschap): V3 {
  if (gebaar === 'schoonmaken' && (gereedschap === 'dweil' || gereedschap === 'grijper')) return [0, 0, -0.62];
  return gebaar === 'schoonmaken' && gereedschap === 'kar' ? [0.05, 0.74, -0.5] : REIKT[gebaar]!;
}

type Doel = ArrayLike<number>;
/** Met de vingers naar een knop, even indrukken en weer terug. */
function drukken(d: Doel, t: number) {
  const los = t < 0.3 || t > 0.8 ? 0.05 : 0;
  hand(PLAN.handR, d[0]!, d[1]!, d[2]! + los, t < 1 ? 1 : 0);
  wil[PLAN.vingerR] = 0.12;
}

/** Hand erheen, dichtknijpen en voor de borst houden. */
function pakken(d: Doel, t: number) {
  if (t < 0.65) hand(PLAN.handR, d[0]!, d[1]!, d[2]!);
  else hand(PLAN.handR, 0.13, 1.14, -0.32);
  wil[PLAN.vingerR] = t < 0.5 ? 0.1 : 1;
}

/** Boven de bak de hand open, en terug. */
function weggooien(d: Doel, t: number) {
  hand(PLAN.handR, d[0]!, d[1]! + 0.1, d[2]!, t < 1 ? 1 : 0);
  wil[PLAN.vingerR] = t < 0.55 ? 1 : 0.05;
}

function handenwassen(d: Doel, t: number) {
  const [c, s] = [Math.cos(t * 8), Math.sin(t * 8)];
  hand(PLAN.handR, d[0]! + 0.014 + 0.008 * c, d[1]! + 0.012 * s, d[2]! + 0.03 * s);
  hand(PLAN.handL, d[0]! - 0.014 - 0.008 * c, d[1]! - 0.012 * s, d[2]! - 0.03 * s);
  wil[PLAN.vingerR] = 0.35 + 0.2 * s;
  wil[PLAN.vingerL] = 0.35 - 0.2 * s;
}

/** Met een doek in rustige lussen: op een blad heen en weer, op een ruit op en neer. */
function afnemen(d: Doel, t: number) {
  const opzij = 0.13 * Math.sin(t * 3.1);
  const lus = 0.05 * Math.sin(t * 6.2);
  const plat = d[1]! < 0.95;
  hand(PLAN.handR, d[0]! + opzij, d[1]! + (plat ? 0.01 : lus), d[2]! + (plat ? lus : 0));
  wil[PLAN.vingerR] = plat ? 0.05 : 0.15;
}

function dweilen(d: Doel, t: number) {
  const zwaai = Math.sin(t * 2.3);
  zet3(PLAN.punt, d[0]! + 0.3 * zwaai, 0, d[2]! + 0.09 * Math.cos(t * 4.6));
  zet3(PLAN.top, 0.07 + 0.07 * zwaai, 1.3, -0.24);
}

const ZAK: V3 = [-0.3, 0.76, -0.14];
/** Een ronde van drie seconden: afval pakken, optillen, in de zak laten vallen. */
function prikken(d: Doel, t: number) {
  const ronde = Math.floor(t / 3);
  const f = t / 3 - ronde;
  const grond: V3 = [d[0]! + 0.16 * Math.sin(ronde * 7.3), 0.02, d[2]! + 0.08 * Math.cos(ronde * 4.1)];
  const naarZak = glij(0.42, 0.62, f) * glij(0.98, 0.8, f);
  tussen(PLAN.punt, grond, [ZAK[0] + 0.02, ZAK[1] + 0.04, ZAK[2] - 0.02], naarZak);
  tussen(PLAN.top, [0.24, 0.98, -0.3], [0.22, 1.25, -0.6], naarZak);
}

/** Een ronde van vier seconden: zak uit de bak tillen en in de kar leggen. */
function legen(d: Doel, t: number) {
  const f = (t / 4) % 1;
  const op = glij(0.3, 0.5, f);
  const opzij = glij(0.5, 0.68, f);
  const terug = glij(0.82, 0.98, f);
  const x = meng(meng(d[0]!, 0, op), -0.42, opzij);
  const y = meng(d[1]!, 1.16, op) - 0.1 * opzij;
  const z = meng(d[2]!, -0.38, op);
  const [hx, hy, hz] = [meng(x, d[0]!, terug), meng(y, d[1]!, terug), meng(z, d[2]!, terug)];
  hand(PLAN.handR, hx + 0.05, hy, hz);
  hand(PLAN.handL, hx - 0.05, hy, hz);
  zet3(PLAN.punt, hx, hy - 0.5, hz);
  zet3(PLAN.top, hx, hy, hz);
  wil[PLAN.zak] = f > 0.26 && f < 0.78 ? 1 : 0;
  wil[PLAN.vingerR] = wil[PLAN.vingerL] = f > 0.24 && f < 0.76 ? 1.1 : 0.2;
}

const HANDVAT = [0.2, 1.0, -0.4] as const;
/** Hoe iemand het gereedschap draagt als er niets te poetsen valt. */
function dragen(gereedschap: Gereedschap, vrij: boolean) {
  if (gereedschap === 'dweil') {
    zet3(PLAN.punt, 0.34, 0.12, -0.3);
    zet3(PLAN.top, 0.31, 1.4, 0.12);
  } else if (gereedschap === 'grijper') {
    zet3(PLAN.punt, 0.34, 0.08, -0.62);
    zet3(PLAN.top, 0.3, 0.88, -0.04);
  } else if (gereedschap === 'kar') {
    zet3(PLAN.kar, 0, 0, -0.84);
    if (!vrij) return;
    hand(PLAN.handR, HANDVAT[0], HANDVAT[1], HANDVAT[2]);
    hand(PLAN.handL, -HANDVAT[0], HANDVAT[1], HANDVAT[2]);
    wil[PLAN.vingerR] = wil[PLAN.vingerL] = 1.2;
  }
}

function schoonmaken(gereedschap: Gereedschap, d: Doel, t: number) {
  if (gereedschap === 'dweil') dweilen(d, t);
  else if (gereedschap === 'grijper') prikken(d, t);
  else if (gereedschap === 'kar') {
    zet3(PLAN.kar, -0.8, 0, -0.3);
    legen(d, t);
  } else afnemen(d, t);
}

const DOE: Partial<Record<Gebaar, (d: Doel, t: number) => void>> = { drukken, pakken, weggooien, handenwassen };
/** Met deze gebaren blijven de handen gewoon aan de kar. */
const AAN_DE_KAR: readonly Gebaar[] = ['staan', 'lopen', 'rennen', 'wachten', 'kijken', 'luisteren'];

/** Beslist waar handen en gereedschap heen willen. `sinds` is hoeveel seconden dit gebaar al duurt. */
export function maakPlan(gebaar: Gebaar, sinds: number, gereedschap: Gereedschap, doel: Doel): Plan {
  wil.fill(0);
  wil[PLAN.vingerR] = wil[PLAN.vingerL] = 0.4;
  dragen(gereedschap, AAN_DE_KAR.includes(gebaar));
  if (gebaar === 'schoonmaken') schoonmaken(gereedschap, doel, sinds);
  else DOE[gebaar]?.(doel, sinds);
  return wil;
}

/** Schuift het echte plan op naar wat gewenst is. Een hand die nog niets deed, begint meteen op de goede plek. */
export function volgPlan(nu: Plan, sec: number, meteen: boolean) {
  const deel = meteen ? 1 : 1 - Math.exp(-sec * 13);
  for (const h of [PLAN.handR, PLAN.handL]) {
    // Een hand die loslaat, laat los waar die was.
    if (wil[h + 3] === 0) for (let k = 0; k < 3; k++) wil[h + k] = nu[h + k]!;
    else if (nu[h + 3]! < 0.02) for (let k = 0; k < 3; k++) nu[h + k] = wil[h + k]!;
  }
  for (let i = 0; i < PLAN.maat; i++) nu[i]! += (wil[i]! - nu[i]!) * deel;
}

/** Een plek in de wereld, gezien vanuit het lijf en in de maat van het lijf. */
export function vanuitLijf(h: Stand, plek: Plaats, schaal: number, uit: Float32Array) {
  const dx = (plek.x - h.x) / schaal;
  const dz = (plek.z - h.z) / schaal;
  uit[0] = Math.cos(h.hoek) * dx + Math.sin(h.hoek) * dz;
  uit[1] = (plek.y - h.y) / schaal;
  uit[2] = Math.cos(h.hoek) * dz - Math.sin(h.hoek) * dx;
}

/** De weg terug: van een plek vanuit het lijf naar een plek in de wereld. */
export function naarWereld(h: Stand, plek: Float32Array, schaal: number, uit: { x: number; y: number; z: number }) {
  const [c, s] = [Math.cos(h.hoek), Math.sin(h.hoek)];
  uit.x = h.x + (c * plek[0]! - s * plek[2]!) * schaal;
  uit.y = h.y + plek[1]! * schaal;
  uit.z = h.z + (s * plek[0]! + c * plek[2]!) * schaal;
}

const greep = new Float32Array(3);
/** Handen om iets groots, op de plek waar dat nu is. */
function pakVast(h: Stand, tilt: Tilt, schaal: number) {
  for (const [plek, waar, vinger] of [[PLAN.handR, tilt.rechts, PLAN.vingerR], [PLAN.handL, tilt.links, PLAN.vingerL]] as const) {
    if (!waar) continue;
    vanuitLijf(h, waar, schaal, greep);
    hand(plek, greep[0]!, greep[1]!, greep[2]!);
    wil[vinger] = 1.15;
  }
}

/** Zoekt uit waar het ding zit, gezien vanuit het lijf, en laat handen en gereedschap erheen gaan. */
export function volgWerk(
  s: { plan: Plan; doel: Float32Array; sinds: number; tilt: boolean },
  h: Stand & { gebaar: Gebaar; reik?: Plaats; tilt?: Tilt },
  sec: number,
  { schaal, gereedschap = 'geen' }: { schaal: number; gereedschap?: Gereedschap },
  meteen: boolean,
) {
  if (reikt(h.gebaar)) {
    if (h.reik) vanuitLijf(h, h.reik, schaal, s.doel);
    else s.doel.set(zonderDoel(h.gebaar, gereedschap));
  }
  maakPlan(h.gebaar, s.sinds, gereedschap, s.doel);
  if (h.tilt) pakVast(h, h.tilt, schaal);
  // Wie loslaat, laat los zoals die vasthield.
  s.tilt = h.tilt !== undefined || (s.tilt && !reikt(h.gebaar));
  volgPlan(s.plan, sec, meteen);
}
