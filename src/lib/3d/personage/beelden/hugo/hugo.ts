import { grijp } from '../../beweging/hand/grijpen';
import { POSE, POSE_MAAT, VOET, zetArm, type Pose } from '../../beweging/pose';
import { onderdeelInStapjes } from '../../onderdelen';
import { Bouwsel } from '../../vorm/bouwsel';
import { beenpunt, hals, hand } from '../../vorm/lijf';
import { BOT, ENKEL_Y, HEUP, vast, weegBeen } from '../../vorm/skelet';
import type { V3 } from '../../vorm/veld';
import { bakBeeld, type Beeld, type Stuk } from '../bakken';
import { gelaat } from '../gelaat';
import { neus, STEEN } from '../steen';
import type { Beeldmaat } from '../index';
import { boek, opBoek, veer } from './boek';
import { haar, plooikraag, verreKop } from './kop';
import { toga } from './toga';

/** Waar de handpalm onder het boek ligt en waar de vingertoppen met de pen rusten. */
const [ONDER, PEN] = [opBoek(-0.05, -0.1, 0.005), opBoek(0.07, 0.1, 0.045)];

/** Het gewicht op het rechterbeen, het linkerbeen naar voren, en het lijf en hoofd naar links gedraaid. */
function sta(): Pose {
  const p = new Float32Array(POSE_MAAT);
  Object.assign(p, { [POSE.bekkenX]: 0.035, [POSE.bekkenY]: -0.018, [POSE.bekkenRol]: 0.05, [POSE.bekkenDraai]: 0.12 });
  Object.assign(p, { [POSE.rugRol]: -0.075, [POSE.rugBuig]: 0.04, [POSE.rugDraai]: 0.08 });
  Object.assign(p, { [POSE.hoofdDraai]: 0.55, [POSE.hoofdKnik]: 0.12, [POSE.hoofdRol]: 0.03 });
  for (const [voet, x, z, draai] of [[POSE.voetR, 0, 0.05, 0.45], [POSE.voetL, -0.045, -0.2, 0.28]] as const) {
    Object.assign(p, { [voet + VOET.x]: x, [voet + VOET.y]: ENKEL_Y, [voet + VOET.z]: z, [voet + VOET.draai]: draai });
  }
  zetArm(p, POSE.armL, 1, 0.4, 0.1, 0.4, 1.4, 1.9, 0.1, 0.5);
  zetArm(p, POSE.armR, 1, 0.5, 0.1, 0.5, 1.4, 1.1, -0.2, 0.75);
  return p;
}

/** Beide handen bij het boek: links houdt het van onderen vast, rechts ligt erop met de pen. */
function legHanden(p: Pose) {
  grijp(p, true, ...ONDER, 1, false, [0.35, -1, 0.35]);
  grijp(p, false, ...PEN, 1, true, [0.45, -1, 0.35]);
}

/** Rozet op de wreef van elke schoen. */
function rozet(bouw: Bouwsel, bladen: number) {
  const punt = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const r = [0.003, 0.02, 0.032, 0.026][Math.round(v * 3)]! * (1 + 0.16 * Math.cos(a * (bladen / 2)));
    const op = [0.016, 0.014, 0.008, -0.006][Math.round(v * 3)]!;
    // De wreef helt naar voren.
    return [HEUP[0] + Math.sin(a) * r, 0.082 + Math.cos(a) * r * 0.62 + op * 0.8, -0.078 + Math.cos(a) * r * 0.78 - op * 0.6];
  };
  const doe = { stof: STEEN, beide: true, weeg: ([x]: V3) => vast(x < 0 ? BOT.voetL : BOT.voetR)([x, 0, 0]) };
  bouw.lap({ kolommen: bladen, rijen: 3, punt }, doe);
}

const KUIT = [[0.06, 0.037], [0.14, 0.036], [0.28, 0.051], [0.38, 0.055], [0.46, 0.051], [0.6, 0.062]] as const;

const FIJNHEID = {
  dichtbij: { haar: [48, 12], kraag: [34, 4, 5], been: [12, 8], rozet: 16, boek: 12 },
  midden: { haar: [24, 6], kraag: [24, 2, 4], been: [6, 3], rozet: 6, boek: 8 },
  ver: { haar: [0, 0], kraag: [10, 2, 3], been: [5, 3], rozet: 0, boek: 4 },
} as const;

/** Alles wat met het lijf meebuigt. */
function kleren(maat: Beeldmaat): Bouwsel {
  const bouw = new Bouwsel();
  const f = FIJNHEID[maat];
  if (maat === 'ver') {
    verreKop(bouw);
    hals(bouw, 5, 1);
    hand(bouw, false);
  } else haar(bouw, f.haar);
  toga(bouw, maat);
  const [plooien, perPlooi, hoog] = f.kraag;
  plooikraag(bouw, plooien, perPlooi, hoog);
  // Strakke kousen.
  const [rond, rijen] = f.been;
  bouw.lap({ kolommen: rond, rijen, punt: beenpunt(KUIT, 0.6, 0.06) }, { stof: STEEN, weeg: weegBeen, beide: true });
  if (f.rozet > 0) rozet(bouw, f.rozet);
  if (maat === 'ver') for (const kant of [-1, 1] as const) neus(bouw, kant);
  return bouw;
}

/** Wat al op zijn plek in het lijf staat, half gedraaid omdat een beeld naar +z kijkt. */
function* losseDingen(maat: Beeldmaat): Generator<void, Stuk> {
  const bouw = new Bouwsel();
  boek(bouw, FIJNHEID[maat].boek);
  if (maat !== 'ver') veer(bouw, opBoek(0.055, 0.085, 0.05), maat === 'dichtbij' ? 12 : 6);
  const vorm = yield* bouw.inStapjes();
  return { vorm: vorm.rotateY(Math.PI), los: true };
}

/** Hugo de Groot, naar het beeld op de Markt in Delft: schrijvend in een open boek, met één been naar voren. */
export function* hugo(maat: Beeldmaat): Generator<void, Beeld> {
  const stukken: Stuk[] = [];
  if (maat !== 'ver') {
    for (const naam of ['huid', 'schoen:nette']) stukken.push({ vorm: yield* onderdeelInStapjes(naam), grof: true });
    stukken.push({ vorm: yield* gelaat(maat === 'dichtbij').inStapjes() });
    yield;
  }
  stukken.push({ vorm: yield* kleren(maat).inStapjes() }, yield* losseDingen(maat));
  return yield* bakBeeld(sta(), stukken, legHanden);
}
