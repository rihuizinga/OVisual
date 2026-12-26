import { glij, heuvel, klem, meng, type V3 } from './veld';

/**
 * Rusthouding: 1,75 meter, voeten op y = 0, gezicht naar -z, rechts is +x, armen iets van het lijf.
 * Hulpbotten draaien half mee, zodat ellebogen, knieën, heupen en schouders niet inzakken.
 */
export const BOT = {
  bekken: 0,
  buik: 1,
  borst: 2,
  nek: 3,
  hoofd: 4,
  schouderL: 5,
  bovenarmL: 6,
  elleboogL: 7,
  onderarmL: 8,
  handL: 9,
  vingersL: 10,
  schouderR: 11,
  bovenarmR: 12,
  elleboogR: 13,
  onderarmR: 14,
  handR: 15,
  vingersR: 16,
  heupL: 17,
  bovenbeenL: 18,
  knieL: 19,
  onderbeenL: 20,
  voetL: 21,
  teenL: 22,
  heupR: 23,
  bovenbeenR: 24,
  knieR: 25,
  onderbeenR: 26,
  voetR: 27,
  teenR: 28,
  koffer: 29,
  stok: 30,
  vingertopL: 31,
  vingertopR: 32,
  duimL: 33,
  duimR: 34,
  /** Hangt aan de borst, en ligt bij het zitten op schoot. */
  rugzak: 35,
  /** Frame van een rolstoel; de wielen gebruiken de botten van koffer (links) en stok (rechts). */
  stoel: 36,
} as const;
export const AANTAL_BOTTEN = 37;

export const ARMHOEK = 0.22;
export const BOVENARM = 0.285;
export const ONDERARM = 0.25;
export const BOVENBEEN = 0.43;
export const ONDERBEEN = 0.425;
export const ENKEL_Y = 0.085;
export const HEUP: V3 = [0.09, ENKEL_Y + BOVENBEEN + ONDERBEEN, 0];
export const SCHOUDER: V3 = [0.158, 1.41, 0.012];
/** Bal van de voet en hiel ten opzichte van de enkel, langs z. */
export const BAL_Z = -0.12;
export const HIEL_Z = 0.055;

/** Bovenkant van de fluit als die op de borst hangt. */
export const FLUITPLEK: V3 = [0, 1.235, -0.168];

const langsArm = (ver: number): V3 => [SCHOUDER[0] + Math.sin(ARMHOEK) * ver, SCHOUDER[1] - Math.cos(ARMHOEK) * ver, SCHOUDER[2]];
export const ELLEBOOG = langsArm(BOVENARM);
export const POLS = langsArm(BOVENARM + ONDERARM);
export const KNOKKELS = langsArm(BOVENARM + ONDERARM + 0.09);
export const plekOpArm = langsArm;
/** Middelste gewricht van de vingers en het begin van de duim. */
const VINGERLID = langsArm(BOVENARM + ONDERARM + 0.132);
const DUIM = langsArm(BOVENARM + ONDERARM + 0.02);

/** Midden van de rugzak op de rug. */
export const RUGZAKPLEK: V3 = [0, 1.2, 0.205];

const zij = ([x, y, z]: V3): V3 => [-x, y, z];
const arm = (k: (p: V3) => V3): V3[] => [SCHOUDER, SCHOUDER, ELLEBOOG, ELLEBOOG, POLS, KNOKKELS].map(k);
const been = (k: (p: V3) => V3): V3[] =>
  (
    [
      HEUP,
      HEUP,
      [HEUP[0], ENKEL_Y + ONDERBEEN, 0],
      [HEUP[0], ENKEL_Y + ONDERBEEN, 0],
      [HEUP[0], ENKEL_Y, 0],
      [HEUP[0], 0.022, BAL_Z],
    ] as V3[]
  ).map(k);
const zelf = (p: V3) => p;

/** Draaipunt van elk bot in rust, op volgorde van `BOT`. */
export const RUST: readonly V3[] = [
  [0, 0.97, 0],
  [0, 1.09, 0.01],
  [0, 1.25, 0.012],
  [0, 1.475, 0.022],
  [0, 1.575, 0.012],
  ...arm(zij),
  ...arm(zelf),
  ...been(zij),
  ...been(zelf),
  [0, 0, 0],
  [0, 0, 0],
  zij(VINGERLID),
  VINGERLID,
  zij(DUIM),
  DUIM,
  RUGZAKPLEK,
  [0, 0, 0],
];

/** Tot vier botten met hun aandeel. */
export type Gewicht = [bot: number, deel: number][];
export type Weger = (p: V3) => Gewicht;

const tussen = (a: number, b: number, t: number): Gewicht => [
  [a, 1 - t],
  [b, t],
];
export const vast =
  (bot: number): Weger =>
  () => [[bot, 1]];

/** Verdeelt over een rij botten met een zachte overgang rond elke grens. */
function langs(waarde: number, grenzen: readonly [bot: number, van: number, tot: number][], eerste: number): Gewicht {
  let bot = eerste;
  for (const [volgend, van, tot] of grenzen) {
    if (waarde <= van) break;
    if (waarde < tot) return tussen(bot, volgend, glij(van, tot, waarde));
    bot = volgend;
  }
  return [[bot, 1]];
}

/** Buik, borst en hals. */
export const weegRomp: Weger = ([, y]) =>
  langs(
    y,
    [
      [BOT.buik, 0.98, 1.13],
      [BOT.borst, 1.15, 1.32],
      [BOT.nek, 1.47, 1.53],
      [BOT.hoofd, 1.54, 1.59],
    ],
    BOT.bekken,
  );

/** Hoe ver langs de arm een plek zit, vanaf de schouder. */
const langsDeArm = ([x, y]: V3) => (Math.abs(x) - SCHOUDER[0]) * Math.sin(ARMHOEK) - (y - SCHOUDER[1]) * Math.cos(ARMHOEK);

/** Laat de schouders van een trui of jas half meedraaien met de arm, zodat de naad dicht blijft. */
export const metSchouders =
  (weeg: Weger): Weger =>
  (p) => {
    const mee =
      glij(0.1, 0.165, Math.abs(p[0])) * Math.max(glij(1.31, 1.4, p[1]), glij(0.158, 0.185, Math.abs(p[0])) * glij(1.29, 1.35, p[1]));
    if (mee <= 0) return weeg(p);
    return [
      [BOT.borst, 1 - mee],
      [p[0] < 0 ? BOT.schouderL : BOT.schouderR, mee],
    ];
  };

/** Mouw en huid van de arm; `ver` is meters langs de arm vanaf de schouder. */
export function weegArm(p: V3): Gewicht {
  const b = p[0] < 0 ? BOT.schouderL : BOT.schouderR;
  const ver = langsDeArm(p);
  return langs(
    ver,
    [
      [b, -0.075, -0.045],
      [b + 1, 0.01, 0.09],
      [b + 2, BOVENARM - 0.05, BOVENARM - 0.005],
      [b + 3, BOVENARM + 0.005, BOVENARM + 0.05],
      [b + 4, BOVENARM + ONDERARM - 0.012, BOVENARM + ONDERARM + 0.014],
    ],
    BOT.borst,
  );
}

/** Broekspijp en huid van het been. */
export function weegBeen(p: V3): Gewicht {
  const b = p[0] < 0 ? BOT.heupL : BOT.heupR;
  const knie = ENKEL_Y + ONDERBEEN;
  return langs(
    -p[1],
    [
      [b, -1.0, -0.925],
      [b + 1, -0.915, -0.82],
      [b + 2, -knie - 0.065, -knie - 0.008],
      [b + 3, -knie + 0.008, -knie + 0.065],
      [b + 4, -ENKEL_Y - 0.035, -ENKEL_Y + 0.01],
    ],
    BOT.bekken,
  );
}

/** Romp tot de heup, daaronder steeds meer mee met de benen: voor zomen van truien, jassen en rokken. */
export function weegPand(p: V3): Gewicht {
  const [x, y, z] = p;
  if (y > 0.98) return weegRomp(p);
  const mee = glij(0.96, 0.74, y) * meng(1, meng(0.72, 1, glij(0.72, 0.57, y)), glij(-0.03, 0.09, z));
  const rechts = glij(-0.11, 0.11, x);
  const [l, r] = [mee * (1 - rechts), mee * rechts];
  const scheen = glij(0.56, 0.4, y) * 0.75;
  if (scheen === 0)
    return [
      [BOT.bekken, 1 - mee],
      [BOT.bovenbeenL, l],
      [BOT.bovenbeenR, r],
    ];
  return [
    [BOT.bovenbeenL, l * (1 - scheen)],
    [BOT.bovenbeenR, r * (1 - scheen)],
    [BOT.onderbeenL, l * scheen],
    [BOT.onderbeenR, r * scheen],
  ];
}

/** Schoen: buigt bij de bal van de voet. */
export function weegVoet(p: V3): Gewicht {
  const b = p[0] < 0 ? BOT.voetL : BOT.voetR;
  if (p[1] > ENKEL_Y + 0.03) return weegBeen(p);
  return tussen(b, b + 1, glij(BAL_Z + 0.025, BAL_Z - 0.02, p[2]));
}

/** Hoe ver een plek meegroeit met bouw en vorm: [buik, borst, heupen en taille, dikte]. */
export function rekVan([x, y, z]: V3): [number, number, number, number] {
  const voor = glij(0.04, -0.09, z);
  const buik = heuvel(y, 1.07, 0.13) * (0.35 + 0.65 * voor);
  const borst = Math.exp(-(((Math.abs(x) - 0.068) / 0.058) ** 2) - ((y - 1.285) / 0.066) ** 2) * glij(-0.02, -0.08, z);
  const heup = heuvel(y, 0.94, 0.1) - 0.75 * heuvel(y, 1.13, 0.075) - 0.35 * heuvel(y, 1.4, 0.07) * glij(0.08, 0.17, Math.abs(x));
  const dik = klem(glij(0.05, 0.3, y) * (1 - 0.65 * glij(1.42, 1.5, y)));
  return [buik, borst, heup, dik];
}
