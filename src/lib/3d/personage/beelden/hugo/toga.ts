import { mouwen, rompveld, type Snit } from '../../kleding/snit';
import type { Bouwsel } from '../../vorm/bouwsel';
import { armkoker, omhul, rondom, verloop } from '../../vorm/mantel';
import { BOT, BOVENARM, metSchouders, ONDERARM, plekOpArm, vast, weegArm, weegPand } from '../../vorm/skelet';
import { glij, heuvel, meng, type V3 } from '../../vorm/veld';
import { STEEN } from '../steen';

/** Diepe, lange plooien die niet allemaal even breed zijn: smalle ruggen met brede dalen ertussen. */
const plooien = (y: number, u: number, diep: number) => {
  const rug = Math.abs(Math.sin(u * 4.5 + 0.9 * Math.sin(u * 2 + 0.6) + 0.5 * glij(1, 0.2, y)));
  const klein = Math.sin(u * 15 + 1.3 * Math.sin(u * 3) + y * 2);
  return diep * (1 - 1.7 * rug + 0.28 * klein) * glij(1.4, 0.95, y);
};

/** Boven het voorste been is de stof schuin van de heup over het bovenbeen getrokken: daar lopen de plooien schuin mee. */
const trek = (y: number, u: number) =>
  0.014 * Math.sin((u * 2.2 - y * 7) * 2.2) * heuvel(u, -0.75, 0.6) * glij(1.0, 0.8, y);

const TOGA: Snit = {
  dik: 0.038,
  zoom: 0.045,
  wijd: (y) => [0.2 + 0.1 * glij(1.2, 0.05, y), 0.145 + 0.09 * glij(1.15, 0.05, y)],
  plooien: 0.4,
  bobbel: (y, u) => plooien(y, u, 0.034) + trek(y, u),
};
const GEWAAD: Snit = {
  dik: 0.016,
  zoom: 0.16,
  wijd: (y) => [0.155 + 0.045 * glij(1.05, 0.2, y), 0.112 + 0.05 * glij(1.05, 0.2, y)],
  plooien: 0.8,
  bobbel: (y, u) => 0.028 * (1 - 1.8 * Math.abs(Math.sin(u * 6 + 0.8 * Math.sin(u * 3 + 1)))) * glij(1.0, 0.6, y),
};

/** Hoe ver de stof opgetild is, van 0 tot 1: boven het been dat naar voren staat, links voor. `u` is de kijkrichting. */
const opgetild = (u: number) => heuvel(u, 0.86, 0.13);

/** Halve opening van de toga, links en rechts: links is hij schuin over het been naar het midden getrokken. */
const OPEN = { links: (y: number) => 0.085 - 0.06 * glij(0.95, 0.45, y), rechts: (y: number) => 0.065 + 0.03 * glij(1.0, 0.3, y) };

type Vakken = readonly [rond: number, hoog: number];

/** Lap om het lijf; onder het middel krimpt hij waar hij opgetild is, en daar bolt hij naar voren. */
function vlak(snit: Snit, til: number, top: number) {
  const veld = rompveld(snit);
  const strak = omhul({ veld, midden: [0, 1.32, 0.012], tot: snit.zoom, koepel: 0.24, top, ver: 0.5 });
  const punt = (u: number, v: number): V3 => {
    const [x, y, z] = strak(((u % 1) + 1) % 1, v);
    const op = opgetild(((u % 1) + 1) % 1) * glij(1.05, 0.5, y);
    const zak = op * til * Math.max(0, 1.02 - y);
    const k = 1 + 0.12 * op;
    return [x * k, y + zak, z * k];
  };
  return { punt };
}

/** Het gewaad onder de toga, met de zoom schuin omhoog boven het voorste been. */
function onderkleed(bouw: Bouwsel, [rond, hoog]: Vakken) {
  const { punt } = vlak(GEWAAD, 0.32, 1);
  bouw.lap({ kolommen: rond, rijen: hoog, punt }, { stof: STEEN, weeg: weegPand });
  // De binnenkant van de zoom, want je kijkt er van onderen in.
  const binnen = (u: number, v: number): V3 => {
    const [x, y, z] = punt(u, 1 - v * 0.4);
    return [x * 0.95, y + 0.004, z * 0.95];
  };
  bouw.lap({ kolommen: rond, rijen: 2, punt: binnen, keer: true }, { stof: STEEN, weeg: weegPand });
}

/** Bont is een dikke rol met plukken. */
const pluk = (a: number, b: number, diep: number) => diep * (Math.sin(a * 2.1 + 1.7 * Math.sin(b)) * Math.sin(b * 1.3 + Math.sin(a)));

/** De toga zelf: open van voren, met een brede bontrand langs beide kanten. */
function mantel(bouw: Bouwsel, [rond, hoog]: Vakken, bont: Vakken) {
  const { punt } = vlak(TOGA, 0.3, 0.94);
  const rand = (t: number, v: number, kant?: 'links' | 'rechts'): V3 => {
    const y = punt(0.02, v)[1];
    const [van, tot] = [OPEN.rechts(y), 1 - OPEN.links(y)];
    if (!kant) return punt(meng(van, tot, t), v);
    return punt(kant === 'rechts' ? van + t : tot - t, v);
  };
  const weeg = metSchouders(weegPand);
  bouw.lap({ kolommen: rond, rijen: hoog, punt: (u, v) => rand(u, v), plat: true }, { stof: STEEN, weeg });
  const binnen = (u: number, v: number): V3 => {
    const [x, y, z] = rand(u, 1 - v);
    // Aan de zoom en langs de voorkant komen binnen en buiten bij elkaar, zodat er geen kier is.
    const k = v === 0 || u === 0 || u === 1 ? 1 : 0.93;
    return [x * k, y, z * k];
  };
  bouw.lap({ kolommen: Math.round(rond / 1.6), rijen: hoog < 10 ? 3 : 5, punt: binnen, plat: true, keer: true }, { stof: STEEN, weeg });
  for (const kant of ['links', 'rechts'] as const) {
    const strook = (u: number, v: number): V3 => {
      const langs = meng(0.31, 1, v);
      const breed = meng(0.115, 0.075, glij(0.31, 0.5, langs));
      const dik = 0.35 + 0.65 * glij(0.31, 0.4, langs);
      const [x, y, z] = rand(u === 0 ? 0.02 : meng(-0.014, breed, u), langs, kant);
      // De rol slaat om de rand van de stof heen naar binnen, zodat er nergens een kier zit.
      const bol = u === 0 ? -0.036 : u === 1 ? -0.026 : dik * (0.034 * Math.sqrt(1 - (u * 2 - 1) ** 2) + pluk(u * 5, v * 30, 0.005));
      const r = Math.hypot(x, z) || 1;
      return [x * (1 + bol / r), y - (v === 1 ? 0.008 : 0), z * (1 + bol / r)];
    };
    bouw.lap({ kolommen: bont[0], rijen: bont[1], punt: strook, plat: true }, { stof: STEEN, weeg });
  }
}

/** De sjaal van bont van hals tot schouder: halve breedte, halve diepte en hoogte. */
const SJAAL = {
  breed: [[0, 0.085], [0.25, 0.17], [0.5, 0.245], [0.75, 0.286], [1, 0.278]],
  diep: [[0, 0.08], [0.25, 0.125], [0.5, 0.16], [0.75, 0.18], [1, 0.172]],
  hoog: [[0, 1.5], [0.25, 1.475], [0.5, 1.425], [0.75, 1.335], [1, 1.245]],
} as const;

/** Brede bontkraag die als een sjaal over beide schouders ligt; van voren hangt hij lager en gaat hij over in de bontrand. */
function sjaal(bouw: Bouwsel, [rond, rijen]: Vakken) {
  const punt = (u: number, v: number): V3 => {
    const om = meng(0.05, 0.95, u);
    const [rx, rz] = rondom(om);
    const voor = glij(-0.45, -0.95, rz);
    const bobbel = 1 + pluk(u * 34, v * 6, 0.02) * Math.sin(Math.PI * v);
    const y = verloop(SJAAL.hoog, v) - 0.12 * voor * v;
    // De voorkanten slaan om naar het lijf, zodat je er niet onder kijkt.
    const in_ = u === 0 || u === 1 ? 0.72 : v === 1 ? 0.9 : 1;
    return [rx * verloop(SJAAL.breed, v) * bobbel * in_, y, 0.012 + rz * verloop(SJAAL.diep, v) * bobbel * in_];
  };
  const doe = { stof: STEEN, weeg: vast(BOT.borst) };
  bouw.lap({ kolommen: rond, rijen, punt, plat: true }, doe);
  // Bij de hals kijk je van voren tegen de binnenkant aan.
  bouw.lap({ kolommen: Math.ceil(rond / 2), rijen: 1, punt: (u, v) => punt(u, v * 0.6), plat: true, keer: true }, doe);
}

/** Tot hier langs de arm, net onder de elleboog, hangt de wijde mouw. */
const MOUW_TOT = BOVENARM + 0.02;

/** Heel wijde mouw met een brede rol bont eraan en van binnen dicht; de bovenkant zit onder de sjaal. */
function wijdeMouw(bouw: Bouwsel, [rond, rijen]: Vakken) {
  const straal = (langs: number, u: number) => {
    const val = glij(0.0, MOUW_TOT, langs);
    return (0.078 + 0.036 * val + 0.009 * Math.sin(u * 19 + langs * 5) * val) * meng(0.4, 1, glij(-0.05, 0.06, langs));
  };
  const doe = { stof: STEEN, weeg: weegBoven, beide: true };
  bouw.lap({ kolommen: rond, rijen, punt: armkoker(-0.05, MOUW_TOT, straal) }, doe);
  const bont = (u: number, v: number): V3 => {
    const a = v * Math.PI * 2;
    const langs = MOUW_TOT + 0.034 * Math.sin(a);
    return armkoker(langs, langs, () => 0.112 + 0.022 * Math.cos(a) + pluk(u * 26, v * 6, 0.004))(u, 0);
  };
  bouw.lap({ kolommen: rond, rijen: 5, punt: bont }, doe);
  const dicht = (u: number, v: number): V3 => {
    const langs = MOUW_TOT - 0.03 * v;
    return armkoker(langs, langs, () => meng(0.108, 0.02, v))(u, 0);
  };
  // Zo'n plat deksel ziet er van beide kanten dicht uit.
  for (const keer of [false, true]) bouw.lap({ kolommen: rond, rijen: 1, punt: dicht, keer }, doe);
}
/** De wijde mouw hoort bij de bovenarm en buigt bij de elleboog niet mee. */
const weegBoven = (p: V3) => {
  const [, y] = p;
  const grens = plekOpArm(BOVENARM - 0.06)[1];
  return y > grens ? weegArm(p) : weegArm([Math.sign(p[0]) * plekOpArm(BOVENARM - 0.06)[0], grens, p[2]]);
};

/** Vakken rondom en in de hoogte. */
const FIJNHEID = {
  dichtbij: { toga: [64, 16], onder: [44, 7], bont: [4, 24], kraag: [36, 4], mouw: [12, 3], arm: { rond: 16, hoog: 7 } },
  midden: { toga: [26, 6], onder: [16, 4], bont: [3, 7], kraag: [16, 3], mouw: [6, 2], arm: { rond: 11, hoog: 4 } },
  ver: { toga: [16, 6], onder: [9, 4], bont: [2, 5], kraag: [9, 3], mouw: [6, 2], arm: { rond: 12, hoog: 4 } },
} as const;

/** Zware toga met bont, open over een gewaad, met smalle mouwen eronder. */
export function toga(bouw: Bouwsel, maat: keyof typeof FIJNHEID) {
  const f = FIJNHEID[maat];
  onderkleed(bouw, f.onder);
  mantel(bouw, f.toga, f.bont);
  sjaal(bouw, f.kraag);
  wijdeMouw(bouw, f.mouw);
  mouwen(bouw, { wijd: 0.01, tot: BOVENARM + ONDERARM + 0.004 }, STEEN, f.arm);
}
