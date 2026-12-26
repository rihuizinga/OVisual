import { BAL_Z, BOVENBEEN, ENKEL_Y, HEUP, HIEL_Z, ONDERBEEN } from '../vorm/skelet';
import { POSE, VOET, type Pose } from './pose';

const TAU = Math.PI * 2;
const BEEN = (BOVENBEEN + ONDERBEEN) * 0.998;
const HIEL_OMHOOG = 0.34;
const HIEL_LOS = -0.78;

const zacht = (van: number, tot: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - van) / (tot - van)));
  return t * t * (3 - 2 * t);
};

/** Van wandelen (0) naar rennen (1). */
export const rendeel = (snelheid: number) => zacht(1.9, 2.7, snelheid);
/** Meters per twee stappen: wie harder gaat, neemt grotere én snellere stappen. */
export function schrede(snelheid: number): number {
  const ren = rendeel(snelheid);
  return 1.18 * Math.max(0.05, snelheid) ** 0.55 * (1 - ren) + (0.8 + 0.52 * snelheid) * ren;
}
/** Deel van de schrede dat een voet op de grond staat. */
export const staandeel = (snelheid: number) => 0.62 - 0.26 * rendeel(snelheid);

/** `plek` is waar de voet op de grond hoort; op een trap bepaalt die de hoogte, niet de enkel die eroverheen rolt. */
const enkel = { y: 0, z: 0, kantel: 0, plek: 0 };

/** Voet op de grond: rolt over hiel, zool en bal. Het punt dat de grond raakt, blijft precies liggen. */
function staandeVoet(deel: number, weg: number, nadruk: number) {
  const plek = (deel - 0.5) * weg;
  const kantel = deel < 0.5 ? HIEL_OMHOOG * nadruk * (1 - zacht(0, 0.2, deel)) : HIEL_LOS * nadruk * zacht(0.55, 1.08, deel);
  const draaipunt = kantel > 0 ? HIEL_Z : BAL_Z;
  const c = Math.cos(kantel);
  const s = Math.sin(kantel);
  enkel.y = ENKEL_Y * c + draaipunt * s;
  enkel.z = plek + draaipunt + ENKEL_Y * s - draaipunt * c;
  enkel.kantel = kantel;
  enkel.plek = plek;
}

function zetVoet(p: Pose, voet: number, fase: number, snelheid: number, helling: number) {
  const ren = rendeel(snelheid);
  const weg = schrede(snelheid) * staandeel(snelheid);
  const grond = staandeel(snelheid);
  const nadruk = Math.min(1, 0.25 + snelheid * 0.62) * (1 - 0.7 * Math.min(1, Math.max(0, -helling) * 2));
  if (fase < grond) {
    staandeVoet(fase / grond, weg, nadruk);
  } else {
    const w = (fase - grond) / (1 - grond);
    staandeVoet(1, weg, nadruk);
    const { y: y1, z: z1, kantel: k1, plek: plek1 } = enkel;
    staandeVoet(0, weg, nadruk);
    const w2 = w * w;
    const w3 = w * w * w;
    // Begint en eindigt met de snelheid van de grond, dus zonder schok bij het neerzetten.
    const mee = schrede(snelheid) * (1 - grond);
    const oud = 2 * w3 - 3 * w2 + 1;
    const nieuw = 3 * w2 - 2 * w3;
    const duw = (2 * w3 - 3 * w2 + w) * mee;
    enkel.z = oud * z1 + nieuw * enkel.z + duw;
    enkel.plek = oud * plek1 + nieuw * enkel.plek + duw;
    const boog = Math.sin(Math.PI * Math.min(1, w * (1.15 - 0.15 * w)));
    enkel.y = y1 + (enkel.y - y1) * w + boog * (0.035 + 0.17 * ren + Math.abs(helling) * 0.22);
    enkel.kantel = k1 + (enkel.kantel - k1) * zacht(0.15, 0.85, w) - ren * 0.35 * boog;
  }
  p[voet + VOET.x] = (voet === POSE.voetL ? 1 : -1) * (0.022 + 0.022 * ren);
  p[voet + VOET.y] = enkel.y - enkel.plek * helling;
  p[voet + VOET.z] = enkel.z;
  p[voet + VOET.kantel] = enkel.kantel;
  p[voet + VOET.draai] = 0.07;
  p[voet + VOET.teen] = fase < grond ? Math.max(0, -enkel.kantel) : 0.15 * ren;
}

/** Hoe ver het bekken moet zakken zodat het been op de grond de voet haalt. */
function tekort(p: Pose, voet: number): number {
  const dz = p[voet + VOET.z]! - p[POSE.bekkenZ]!;
  const hoog = Math.sqrt(Math.max(0.05, BEEN * BEEN - dz * dz)) + p[voet + VOET.y]!;
  return HEUP[1] + p[POSE.bekkenY]! - hoog;
}

/** Hoeveel het lijf zich naar een been voegt: helemaal als het staat, en vloeiend los en weer vast in de lucht. */
function belast(fase: number, snelheid: number): number {
  const w = (fase - staandeel(snelheid)) / (1 - staandeel(snelheid));
  return w < 0 ? 1 : 1 - zacht(0, 0.45, w) + zacht(0.6, 1, w);
}

function zetArmen(p: Pose, fase: number, snelheid: number, ren: number) {
  const uit = (0.12 + 0.2 * Math.min(1.6, snelheid)) * (1 - ren) + 0.72 * ren;
  for (const [arm, kant] of [
    [POSE.armL, -1],
    [POSE.armR, 1],
  ] as const) {
    const zwaai = kant * Math.cos(TAU * (fase - 0.04));
    p[arm] = zwaai * uit + 0.04 - 0.12 * ren;
    p[arm + 1] = -0.12 + 0.1 * ren;
    p[arm + 2] = 0.12 + 0.3 * ren;
    p[arm + 3] = (0.26 + 0.2 * Math.max(0, zwaai) * uit * 2) * (1 - ren) + (1.5 + 0.25 * zwaai) * ren;
    p[arm + 4] = 0.1;
    p[arm + 5] = 0.05;
    p[arm + 6] = 0;
    p[arm + 7] = 0.45 + 0.75 * ren;
  }
}

/** Eén moment van lopen of rennen. `helling` is meters omhoog per meter vooruit, zoals op een trap. */
export function zetGang(p: Pose, fase: number, snelheid: number, helling: number) {
  const ren = rendeel(snelheid);
  const kracht = Math.min(1, snelheid / 1.2);
  p.fill(0);
  zetVoet(p, POSE.voetL, fase, snelheid, helling);
  zetVoet(p, POSE.voetR, (fase + 0.5) % 1, snelheid, helling);
  const midden = staandeel(snelheid) / 2;
  const wieg = Math.cos(2 * TAU * (fase - midden));
  p[POSE.bekkenX] = -0.02 * Math.cos(TAU * (fase - midden)) * (1 - 0.6 * ren);
  p[POSE.bekkenY] = (-0.014 + 0.014 * wieg * kracht) * (1 - ren) + (-0.055 - 0.032 * wieg) * ren - Math.abs(helling) * 0.05;
  p[POSE.bekkenZ] = -0.03 * ren - Math.max(0, helling) * 0.06;
  const links = tekort(p, POSE.voetL) * belast(fase, snelheid);
  const rechts = tekort(p, POSE.voetR) * belast((fase + 0.5) % 1, snelheid);
  p[POSE.bekkenY]! -= Math.max(0, links, rechts);
  p[POSE.bekkenKantel] = -0.05 - 0.12 * ren;
  p[POSE.bekkenDraai] = -0.09 * kracht * Math.cos(TAU * fase);
  p[POSE.bekkenRol] = -0.035 * kracht * Math.cos(TAU * (fase - midden));
  p[POSE.rugBuig] = 0.02 - 0.12 * ren - Math.max(0, helling) * 0.25;
  p[POSE.rugDraai] = 0.19 * kracht * Math.cos(TAU * fase);
  p[POSE.rugRol] = 0.04 * kracht * Math.cos(TAU * (fase - midden));
  p[POSE.hoofdKnik] = 0.03 + 0.2 * ren - (Math.abs(helling) > 0.15 ? 0.22 : 0);
  p[POSE.hoofdDraai] = -0.09 * kracht * Math.cos(TAU * fase);
  p[POSE.wapper] = 0.12 * kracht + 0.25 * ren;
  zetArmen(p, fase, snelheid, ren);
}
