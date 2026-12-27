import { mouwen, opStof, romp, type Snit } from '../kleding/snit';
import { blok } from '../kleding/spullen';
import { Bouwsel } from '../vorm/bouwsel';
import { armkoker, rondom } from '../vorm/mantel';
import { hand } from '../vorm/lijf';
import { BOT, BOVENARM, ONDERARM, plekOpArm, vast, weegArm, weegRomp } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { glij, meng, type V3 } from '../vorm/veld';

export const STEEN = STOF.jas;
const HAND = BOVENARM + ONDERARM;
/** Zware stof: diepe plooien die onderaan steeds verder uitstaan. */
const baan = (y: number, u: number, diep: number) =>
  diep * (Math.sin(u * 13 + 1.1 * Math.sin(u * 3)) + 0.4 * Math.sin(u * 23 + 1)) * glij(1.2, 0.45, y);

const TOGA: Snit = {
  dik: 0.034,
  zoom: 0.035,
  wijd: (y) => [0.18 + 0.085 * glij(1.15, 0.05, y), 0.13 + 0.085 * glij(1.15, 0.05, y)],
  plooien: 0.4,
  bobbel: (y, u) => baan(y, u, 0.016),
};
const ONDERKLEED: Snit = {
  dik: 0.016,
  zoom: 0.075,
  wijd: (y) => [0.155 + 0.05 * glij(1.05, 0.1, y), 0.112 + 0.055 * glij(1.05, 0.1, y)],
  plooien: 0.8,
  bobbel: (y, u) => baan(y, u, 0.007),
};
/** De toga hangt open: van een kier op de borst tot een handbreed bij de voeten. */
const open = (y: number) => 0.045 + 0.03 * glij(1.15, 1.42, y) + 0.02 * glij(0.9, 0.1, y);

/** Hier, langs de arm, houdt de wijde mouw op; de pols met de mouw eronder steekt eruit. */
const MOUW_TOT = HAND - 0.085;
/** Halverwege de lap slaat de stof om en loopt hij binnenin terug tot strak om de arm: zo is de mouw van binnen dicht. */
const OMSLAG = 0.8;

/** Wijde mouw die naar de pols toe openvalt; onderaan hangt hij het verst door. */
function wijdeMouw(bouw: Bouwsel, rond: number, rijen: number) {
  const straal = (langs: number, u: number) => {
    const val = glij(0.12, MOUW_TOT, langs);
    return 0.066 + 0.026 * val + (0.006 * Math.sin(u * 31 + langs * 9) + 0.003 * Math.sin(u * 50)) * val;
  };
  const koker = armkoker(-0.05, MOUW_TOT, straal);
  const punt = (u: number, v: number): V3 => {
    const [buiten, om] = [Math.min(1, v / OMSLAG), Math.max(0, (v - OMSLAG) / (1 - OMSLAG))];
    const [x, y, z] = koker(u, buiten);
    const [ax, ay, az] = plekOpArm(meng(-0.05, MOUW_TOT, buiten));
    const [dx, dy, dz] = plekOpArm(meng(-0.05, MOUW_TOT, buiten) - 0.045 * om);
    const mee = meng(1, 0.3, glij(0, 1, om)) * meng(0.72, 1, glij(0, 0.12, v));
    return [dx + (x - ax) * mee, dy + (y - ay) * mee, dz + (z - az) * mee];
  };
  bouw.lap({ kolommen: rond, rijen, punt }, { stof: STEEN, weeg: weegArm, beide: true });
}

/** Molensteenkraag: een dikke ring van gesteven plooien, van voren iets lager. */
function plooikraag(bouw: Bouwsel, rond: number, rijen: number) {
  const plooien = Math.round(rond / 4);
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const a = v * Math.PI * 2;
    const straal = 0.112 + 0.056 * Math.cos(a);
    const uit = glij(0.07, 0.16, straal);
    const golf = 0.014 * uit * Math.sin(u * Math.PI * 2 * plooien);
    const y = 1.492 + 0.021 * Math.sin(a) * (1 - 0.35 * uit) + golf + 0.012 * uit;
    return [rx * straal, y + rz * straal * 0.16, 0.018 + rz * straal * 0.98];
  };
  bouw.lap({ kolommen: rond, rijen, punt }, { stof: STEEN, weeg: vast(BOT.borst) });
}

/** Knoopjes van boven naar beneden over het onderkleed. */
function knoopjes(bouw: Bouwsel, veld: ReturnType<typeof romp>) {
  for (let y = 1.36; y > 0.98; y -= 0.062) {
    const [x0, y0, z0] = opStof(veld, 0, y, 0.002);
    const punt = (u: number, v: number): V3 => {
      const [a, b] = [u * Math.PI * 2, v * Math.PI];
      return [x0 + Math.sin(b) * Math.cos(a) * 0.0085, y0 + Math.cos(b) * 0.0085, z0 + Math.sin(b) * Math.sin(a) * 0.0085];
    };
    bouw.lap({ kolommen: 6, rijen: 4, punt }, { stof: STEEN, weeg: weegRomp });
  }
}

/** Hoofd met haar en baard in een paar vlakken, voor verderop. */
function kop(bouw: Bouwsel) {
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const b = v * Math.PI;
    const baard = 0.035 * glij(0.55, 0.85, v) * glij(0.2, -0.8, rz);
    return [rx * Math.sin(b) * 0.09, 1.64 + Math.cos(b) * 0.135 - baard, 0.002 + rz * Math.sin(b) * 0.108 - baard * 0.4];
  };
  bouw.lap({ kolommen: 9, rijen: 7, punt }, { stof: STEEN, weeg: vast(BOT.hoofd) });
}

/** Hoeveel vakken elk stuk krijgt. */
const FIJNHEID = {
  dichtbij: { toga: { rond: 48, hoog: 18 }, onder: { rond: 24, hoog: 10 }, mouw: [18, 18], kraag: [88, 6] },
  midden: { toga: { rond: 22, hoog: 9 }, onder: { rond: 8, hoog: 5 }, mouw: [9, 10], kraag: [44, 3] },
} as const;

/** Van de arm in de wijde mouw zie je alleen het eind: een gladde koker tot in de hand, zodat er nergens een gat zit. */
const pols = (bouw: Bouwsel, kolommen: number) =>
  bouw.lap(
    { kolommen, rijen: 2, punt: armkoker(0.3, HAND + 0.02, (langs) => 0.041 - 0.03 * (langs - 0.3)) },
    { stof: STEEN, weeg: weegArm, beide: true },
  );

/** Van een schoen zie je onder de toga alleen de neus. */
export const neus = (bouw: Bouwsel, kant: 1 | -1) =>
  blok(bouw, {
    midden: [kant * 0.09, 0.045, -0.07],
    maat: [0.046, 0.045, 0.13],
    rond: 0.035,
    stof: STEEN,
    weeg: vast(kant < 0 ? BOT.voetL : BOT.voetR),
    fijn: 6,
  });

/** Voor verderop: gladde stof, want er zijn te weinig hoeken voor plooien, met een eenvoudig hoofd erbij. */
export function silhouet(): Bouwsel {
  const bouw = new Bouwsel();
  romp(bouw, { ...TOGA, bobbel: undefined }, STEEN, { rond: 12, hoog: 4 });
  wijdeMouw(bouw, 6, 5);
  pols(bouw, 5);
  plooikraag(bouw, 14, 4);
  kop(bouw);
  hand(bouw, false);
  return bouw;
}

/** Lange toga over een dichtgeknoopt onderkleed, met een plooikraag. */
export function gewaad(maat: keyof typeof FIJNHEID): Bouwsel {
  const bouw = new Bouwsel();
  const f = FIJNHEID[maat];
  const veld = romp(bouw, ONDERKLEED, STEEN, f.onder);
  if (maat === 'dichtbij') knoopjes(bouw, veld);
  else for (const kant of [-1, 1] as const) neus(bouw, kant);
  if (maat === 'dichtbij') mouwen(bouw, { wijd: 0.006, tot: HAND + 0.005 }, STEEN, { rond: 10, hoog: 8 });
  else pols(bouw, 7);
  romp(bouw, TOGA, STEEN, f.toga, { opening: open });
  wijdeMouw(bouw, f.mouw[0], f.mouw[1]);
  plooikraag(bouw, f.kraag[0], f.kraag[1]);
  return bouw;
}

/** Dik boek met een losse rug, plat tegen de palm van de linkerhand. */
export function boek(): Bouwsel {
  const bouw = new Bouwsel();
  const [breed, hoog, dik] = [0.105, 0.145, 0.026];
  const [mx, my, mz] = plekOpArm(HAND + 0.095);
  /** Doos met een iets ingezet blok papier: `rand` is hoe ver het kaft uitsteekt. */
  const doos = (half: V3) => {
    const zijden = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    const punt = (u: number, v: number): V3 => {
      const [a, b] = zijden[Math.round(u * 4) % 4]!;
      const rij = Math.round(v * 3);
      const dicht = rij === 0 || rij === 3 ? 0 : 1;
      return [-(mx - 0.045) + a * half[0] * dicht, my + (rij < 2 ? 1 : -1) * half[1], mz + b * half[2] * dicht];
    };
    bouw.lap({ kolommen: 4, rijen: 3, punt }, { stof: STEEN, weeg: vast(BOT.handL) });
  };
  doos([dik * 0.8, hoog / 2 - 0.006, breed - 0.006]);
  return bouw;
}
