import { ARMHOEK, BOT, FLUITPLEK, POLS } from '../../vorm/skelet';
import { glij, meng, type V3 } from '../../vorm/veld';
import { plek, reikNaarPlek, zetVingerbotten } from '../botten';
import { B, BOTMAAT, draaiNaar, maat, rust } from '../gewrichten';
import { POSE, type Pose } from '../pose';
import { sluitOm, zetVingers } from './vingers';

/** Waar het mondstuk tussen de lippen zit, en het midden van het klankhuis, allebei met iemand in rust. */
export const LIPPEN: V3 = [0, 1.5875, -0.1];
export const KLANKHUIS: V3 = [FLUITPLEK[0], FLUITPLEK[1] - 0.026, FLUITPLEK[2] - 0.002];

/** Waar het klankhuis tussen duim en wijsvinger zit: van de palm af, langs de vingers en naar de duim toe. */
export const KNEEP = { af: 0.05, langs: 0.078, duim: 0.045 };
const VINGERS = sluitOm({ x: KNEEP.af, y: KNEEP.langs, diep: 0.0115, breed: 0.0105 });

const kruis = ([a, b, c]: V3, [d, e, f]: V3): V3 => [b * f - c * e, c * d - a * f, a * e - b * d];
const eenheid = ([x, y, z]: V3): V3 => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
/** Hoe de rechterhand staat: schuin voor de mond met de duim boven, en de vuist eronder, zodat je de fluit en de lippen ziet. */
const VINGERKANT = eenheid([-0.7, 0.35, -0.6]);
const PALMKANT = eenheid(kruis([0, 1, 0.1], VINGERKANT));
const DUIMKANT = kruis(VINGERKANT, PALMKANT);
const [s, c] = [Math.sin(ARMHOEK), Math.cos(ARMHOEK)];
/** Van de hand in rust naar die stand, rij voor rij. */
const STAND = [0, 1, 2].flatMap((r) => [
  VINGERKANT[r]! * s - PALMKANT[r]! * c,
  -VINGERKANT[r]! * c - PALMKANT[r]! * s,
  -DUIMKANT[r]!,
]);

const FLUIT = BOT.stok * BOTMAAT;
const hand = new Float64Array(9);
const huis = new Float64Array(3);

/** Hangt de fluit aan de borst (0) of tussen de lippen (1). Het bot rekent vanaf de rusthouding, zodat het koord meeloopt. */
function legFluit(op: number, bol: number) {
  const [b, h] = [BOT.borst * BOTMAAT, BOT.hoofd * BOTMAAT];
  // Een kind heeft een groter hoofd, maar geen grotere handen.
  const hoofdmaat = Math.hypot(B[h]!, B[h + 4]!, B[h + 8]!) / maat;
  for (let r = 0; r < 3; r++) {
    const [i, j, uit] = [b + r * 4, h + r * 4, FLUIT + r * 4];
    let [hier, daar] = [B[i + 3]!, B[j + 3]!];
    for (let k = 0; k < 3; k++) {
      hier += B[i + k]! * (FLUITPLEK[k]! - rust[BOT.borst * 3 + k]!);
      daar += B[j + k]! * (LIPPEN[k]! - rust[BOT.hoofd * 3 + k]!);
    }
    hier -= B[i + 2]! * bol;
    // Aan de mond kantelt het mondstuk van omhoog naar achteren.
    B[uit] = B[i]!;
    B[uit + 1] = meng(B[i + 1]!, B[j + 2]!, op);
    B[uit + 2] = meng(B[i + 2]!, -B[j + 1]!, op);
    B[uit + 3] = meng(hier, daar, op) - B[uit]! * FLUITPLEK[0] - B[uit + 1]! * FLUITPLEK[1] - B[uit + 2]! * FLUITPLEK[2];
    huis[r] = B[uit + 3]! + B[uit]! * KLANKHUIS[0] + B[uit + 1]! * KLANKHUIS[1] + B[uit + 2]! * KLANKHUIS[2];
    for (let k = 0; k < 3; k++) {
      let som = 0;
      for (let n = 0; n < 3; n++) som += meng(B[i + n]!, B[j + n]! / hoofdmaat, op) * STAND[n * 3 + k]!;
      hand[r * 3 + k] = som / maat;
    }
  }
}

/** Van 0 tot 0,4 pakt de rechterhand de fluit van de borst, en daarna gaan ze samen naar de mond. */
export function zetFluit(p: Pose, w: number, bol = 0) {
  const vast = glij(0, 0.4, w);
  legFluit(glij(0.35, 1, w), bol);
  if (vast <= 0) return;
  zetVingers(p, false, VINGERS, vast);
  for (let r = 0; r < 3; r++) {
    const [x, y, z] = [hand[r * 3]!, hand[r * 3 + 1]!, hand[r * 3 + 2]!];
    const naarKneep = KNEEP.langs * (s * x - c * y) - KNEEP.af * (c * x + s * y) - KNEEP.duim * z;
    plek[r] = huis[r]! - naarKneep * maat;
  }
  reikNaarPlek(p, false, vast, [0.9, -0.75, 0.05]);
  draaiNaar(BOT.handR, hand, vast);
  zetVingerbotten(p, POSE.armR, BOT.schouderR, 1);
}

/** Midden tussen duim en wijsvinger, met de hand in rust. */
export const KNEEPPLEK: V3 = [
  POLS[0] + KNEEP.langs * s - KNEEP.af * c,
  POLS[1] - KNEEP.langs * c - KNEEP.af * s,
  POLS[2] - KNEEP.duim,
];
