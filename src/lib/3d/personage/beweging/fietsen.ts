import type { Plaats, Stand } from '../../wereld/typen';
import { BAL_Z, BOVENBEEN, ENKEL_Y, HEUP, ONDERBEEN, SCHOUDER } from '../vorm/skelet';
import { glij } from '../vorm/veld';
import { grijp } from './hand/grijpen';
import { naar, POSE, VOET, zetArm, type Pose } from './pose';

/** Waar een fiets handen, voeten en zitvlak wil hebben: links eerst, in de wereld. `grepen()` van een fiets geeft dit. */
export interface Fietsgreep {
  handen: readonly [Plaats, Plaats];
  /** Onder de bal van de voet. */
  voeten: readonly [Plaats, Plaats];
  /** Midden bovenop het zadel. */
  zadel: Plaats;
  hoek: number;
  /** Overhellen, naar rechts positief. */
  helling: number;
  /** Neus omhoog is positief. */
  stijging: number;
}

export interface MetFiets {
  greep: Fietsgreep;
  /** Lopen met de fiets rechts naast je, in plaats van erop zitten. */
  aanDeHand?: boolean;
}

const OPSTAPPEN_S = 0.8;
/** Van zadel tot heupgewricht. */
const ZITVLAK = 0.095;
const BEEN = (BOVENBEEN + ONDERBEEN) * 0.992;
const ARM_BEREIK = 0.5;
const PUNT = { voetL: 0, voetR: 3, handL: 6, handR: 9, zadel: 12, maat: 15 } as const;

export function maakRit() {
  return {
    /** Van 0 tot 1: op de fiets, en lopend met de fiets aan de hand. */
    rijdt: 0,
    duwt: 0,
    opFiets: false,
    helling: 0,
    stijging: 0,
    /** Handen, voeten en zadel, gezien vanuit het lijf. */
    punt: new Float32Array(PUNT.maat),
    /** Wat een voet nog moet inhalen als hij van trapper naar grond gaat. */
    naijl: new Float32Array(6),
    /** Verschil met de plek van voor het op- of afstappen: x, y, z en hoek. */
    over: new Float64Array(4),
    rest: 0,
    /** Waar het lijf nu staat. */
    x: 0,
    y: 0,
    z: 0,
    hoek: 0,
  };
}
export type Rit = ReturnType<typeof maakRit>;

const richting = (hoek: number) => Math.atan2(Math.sin(hoek), Math.cos(hoek));

/** Zet het lijf op het zadel of op de eigen plek, en laat dat bij op- en afstappen vloeiend gaan. */
function volgPlek(r: Rit, h: Stand, fiets: Fietsgreep | null, sec: number, meteen: boolean) {
  const x = fiets ? fiets.zadel.x : h.x;
  const z = fiets ? fiets.zadel.z : h.z;
  const hoek = fiets ? fiets.hoek : h.hoek;
  if (r.opFiets !== (fiets !== null)) {
    r.opFiets = fiets !== null;
    r.over[0] = r.x - x;
    r.over[1] = r.y - h.y;
    r.over[2] = r.z - z;
    r.over[3] = richting(r.hoek - hoek);
    // Wie ineens ergens anders staat, is verplaatst en stapt niet op.
    r.rest = meteen || Math.hypot(r.over[0], r.over[1], r.over[2]) > 2 ? 0 : 1;
  }
  r.rest = Math.max(0, r.rest - sec / OPSTAPPEN_S);
  const deel = glij(0, 1, r.rest);
  r.x = x + r.over[0]! * deel;
  r.y = h.y + r.over[1]! * deel;
  r.z = z + r.over[2]! * deel;
  r.hoek = hoek + r.over[3]! * deel;
}

function vanuitLijf(r: Rit, plek: Plaats, schaal: number, begin: number) {
  const dx = (plek.x - r.x) / schaal;
  const dz = (plek.z - r.z) / schaal;
  const c = Math.cos(r.hoek);
  const s = Math.sin(r.hoek);
  r.punt[begin] = c * dx + s * dz;
  r.punt[begin + 1] = (plek.y - r.y) / schaal;
  r.punt[begin + 2] = c * dz - s * dx;
}

/** Een voet die van trapper naar grond moet, gaat er in een boogje heen in plaats van te springen. */
function volgVoet(r: Rit, plek: Plaats, schaal: number, sec: number, meteen: boolean, begin: number) {
  const { punt, naijl } = r;
  const [x, y, z] = [punt[begin]!, punt[begin + 1]!, punt[begin + 2]!];
  vanuitLijf(r, plek, schaal, begin);
  const sprong = Math.hypot(x - punt[begin]!, y - punt[begin + 1]!, z - punt[begin + 2]!);
  const uit = Math.exp(-sec * 9);
  for (let k = 0; k < 3; k++) naijl[begin + k]! *= uit;
  if (meteen || r.rijdt === 0) naijl.fill(0, begin, begin + 3);
  else if (r.rest === 0 && sprong > 0.06 + 2.5 * sec) {
    naijl[begin]! += x - punt[begin]!;
    naijl[begin + 1]! += y - punt[begin + 1]!;
    naijl[begin + 2]! += z - punt[begin + 2]!;
  }
}

/** Houdt bij waar de fiets is ten opzichte van het lijf. Zonder fiets blijft alles op de eigen plek. */
export function volgRit(r: Rit, h: Stand & { fiets?: MetFiets }, sec: number, schaal: number, meteen: boolean) {
  const greep = h.fiets?.greep;
  const rijdt = greep !== undefined && !h.fiets!.aanDeHand;
  const stap = meteen ? 1 : sec / OPSTAPPEN_S;
  volgPlek(r, h, rijdt ? greep : null, sec, meteen);
  r.rijdt = Math.min(1, Math.max(0, r.rijdt + (rijdt ? stap : -stap)));
  r.duwt = Math.min(1, Math.max(0, r.duwt + (greep && !rijdt ? stap : -stap * 2)));
  if (!greep) return;
  volgVoet(r, greep.voeten[0], schaal, sec, meteen, PUNT.voetL);
  volgVoet(r, greep.voeten[1], schaal, sec, meteen, PUNT.voetR);
  vanuitLijf(r, greep.handen[0], schaal, PUNT.handL);
  vanuitLijf(r, greep.handen[1], schaal, PUNT.handR);
  vanuitLijf(r, greep.zadel, schaal, PUNT.zadel);
  r.helling = greep.helling;
  r.stijging = greep.stijging;
}

/** Enkel boven de trapper; is het been te kort, dan gaat de hiel omhoog. Geeft terug hoeveel het dan nog scheelt. */
function zetOpTrapper(p: Pose, r: Rit, begin: number, voet: number, kant: 1 | -1): number {
  const { punt, naijl } = r;
  const wijkt = Math.hypot(naijl[begin]!, naijl[begin + 1]!, naijl[begin + 2]!);
  const x = punt[begin]! + naijl[begin]!;
  const y = punt[begin + 1]! + naijl[begin + 1]! + wijkt * 0.25;
  const z = punt[begin + 2]! + naijl[begin + 2]!;
  const [hx, hy, hz] = [kant * HEUP[0] + p[POSE.bekkenX]!, HEUP[1] + p[POSE.bekkenY]!, p[POSE.bekkenZ]!];
  let kantel = -0.06;
  const hoog = () => y + ENKEL_Y * Math.cos(kantel) + BAL_Z * Math.sin(kantel);
  const diep = () => z + ENKEL_Y * Math.sin(kantel) - BAL_Z * Math.cos(kantel);
  const teVer = () => Math.hypot(x - hx, hoog() - hy, diep() - hz) - BEEN;
  while (kantel > -0.95 && teVer() > 0) kantel -= 0.05;
  p[voet + VOET.x] = x - kant * HEUP[0];
  p[voet + VOET.y] = hoog();
  p[voet + VOET.z] = diep();
  p[voet + VOET.kantel] = kantel;
  p[voet + VOET.draai] = 0.05;
  return teVer();
}

/** Rechtop op het zadel, met de voeten op de trappers; pas daarna buigt de rug tot de handen bij het stuur kunnen. */
export function zetFietsen(p: Pose, r: Rit) {
  const { punt } = r;
  p.fill(0);
  p[POSE.bekkenX] = punt[PUNT.zadel]!;
  p[POSE.bekkenY] = punt[PUNT.zadel + 1]! + ZITVLAK - HEUP[1];
  p[POSE.bekkenZ] = punt[PUNT.zadel + 2]!;
  p[POSE.bekkenRol] = -r.helling;
  const tekort = Math.max(0, zetOpTrapper(p, r, PUNT.voetL, POSE.voetL, -1));
  zetOpTrapper(p, r, PUNT.voetR, POSE.voetR, 1);
  if (tekort > 0) {
    // Stilstaan met één voet aan de grond: van het zadel af schuiven naar die kant.
    p[POSE.bekkenX]! -= tekort * 0.45;
    p[POSE.bekkenY]! -= tekort * 1.05;
    zetOpTrapper(p, r, PUNT.voetL, POSE.voetL, -1);
    zetOpTrapper(p, r, PUNT.voetR, POSE.voetR, 1);
  }
  const hy = (punt[PUNT.handL + 1]! + punt[PUNT.handR + 1]!) / 2 - HEUP[1] - p[POSE.bekkenY]!;
  const hz = (punt[PUNT.handL + 2]! + punt[PUNT.handR + 2]!) / 2 - p[POSE.bekkenZ]!;
  const breed = (punt[PUNT.handR]! - punt[PUNT.handL]!) / 2 - SCHOUDER[0];
  const romp = SCHOUDER[1] - HEUP[1];
  let buig = 0.06;
  while (buig < 1.1 && Math.hypot(breed, hy - romp * Math.cos(buig), hz + romp * Math.sin(buig)) > ARM_BEREIK) buig += 0.03;
  const trap = p[POSE.voetR + VOET.y]! - p[POSE.voetL + VOET.y]!;
  p[POSE.bekkenKantel] = -buig * 0.45 + r.stijging * 0.4;
  p[POSE.rugBuig] = -buig * 0.6;
  p[POSE.rugRol] = r.helling * 0.35 + trap * 0.1;
  p[POSE.hoofdRol] = r.helling * 0.45;
  p[POSE.hoofdKnik] = buig * 0.75;
  for (const arm of [POSE.armL, POSE.armR]) zetArm(p, arm, 1, 0.9, 0.05, 0.2, 0.6, 1.35, 0.25, 1.35);
}

/** Bij het op- en afstappen zwaait het rechterbeen achter het zadel langs. */
export function zwaaiBeen(p: Pose, rijdt: number) {
  const boog = Math.sin(Math.PI * rijdt);
  p[POSE.voetR + VOET.y]! += 0.36 * boog;
  p[POSE.voetR + VOET.z]! += 0.42 * boog;
  p[POSE.voetR + VOET.kantel]! -= 0.7 * boog;
  p[POSE.rugBuig]! -= 0.3 * boog;
}

/** Handen aan het stuur, of lopend links aan het stuur en rechts op het zadel. `los` laat de rechterhand vrij voor een gebaar. */
export function houdFiets(p: Pose, r: Rit, los: number) {
  const { punt, rijdt, duwt } = r;
  const w = glij(0.1, 0.8, rijdt + duwt);
  if (w <= 0) return;
  for (const arm of [POSE.armL, POSE.armR]) {
    const vrij = arm === POSE.armR ? 1 - los : 1;
    naar(p, arm + 4, 1.35, w * vrij);
    naar(p, arm + 7, arm === POSE.armR && duwt > rijdt ? 0.5 : 1.35, w * vrij);
  }
  grijp(p, true, punt[PUNT.handL]!, punt[PUNT.handL + 1]!, punt[PUNT.handL + 2]!, w, false);
  if (duwt > rijdt) grijp(p, false, punt[PUNT.zadel]! - 0.03, punt[PUNT.zadel + 1]! + 0.02, punt[PUNT.zadel + 2]!, w, false);
  else grijp(p, false, punt[PUNT.handR]!, punt[PUNT.handR + 1]!, punt[PUNT.handR + 2]!, w * (1 - los), false);
}

/** Waar je loopt met de fiets rechts naast je: tussen stuur en zadel, met ruimte voor de trapper. */
export function naastFiets({ zadel, handen: [links], hoek }: Fietsgreep): { x: number; z: number; hoek: number } {
  const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
  const vooruit = ((links.x - zadel.x) * s - (links.z - zadel.z) * c) * 0.45;
  return { x: zadel.x + s * vooruit - c * 0.52, z: zadel.z - c * vooruit - s * 0.52, hoek };
}
