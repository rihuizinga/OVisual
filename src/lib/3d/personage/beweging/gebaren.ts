import { wachten } from './wachten/wachten';
import type { Gebaar } from '../../wereld/typen';
import { glij } from '../vorm/veld';
import { klappen } from './hand/klappen';
import { sluitOm, zetVingers } from './hand/vingers';
import { naar, POSE, zetArm, type Pose } from './pose';

/** Een gebaar legt zijn bewegingen over staan, lopen of zitten heen; `w` is hoe ver het al begonnen is. */
export type Beweging = (p: Pose, w: number, tijd: number, eigen: number, sinds: number, dienst: boolean, zit: number) => void;

const golf = (tijd: number, traag: number, eigen: number) => Math.sin(tijd / traag + eigen * 6.283);
const puls = (x: number) => Math.max(0, x) ** 3;

/** Handen onderstrepen wat iemand zegt: om de beurt groot en klein, nooit precies hetzelfde. */
const praten: Beweging = (p, w, tijd, eigen, _sinds, _dienst, zit) => {
  const maat = 0.5 + 0.5 * golf(tijd, 1.9, eigen);
  const tik = golf(tijd, 0.24, eigen) * (0.4 + 0.6 * puls(golf(tijd, 0.83, eigen)));
  const rechts = w * (0.35 + 0.65 * maat);
  const links = w * (0.9 - 0.75 * maat);
  zetArm(p, POSE.armR, rechts, 0.42 + 0.1 * tik, 0.0, 0.32 + 0.22 * golf(tijd, 0.7, eigen), 1.28 + 0.16 * tik, -0.75, 0.1 * tik, 0.32);
  zetArm(p, POSE.armL, links, 0.36 - 0.1 * tik, 0.02, 0.36 + 0.2 * golf(tijd, 0.6, eigen * 2), 1.2 - 0.18 * tik, -0.7, 0.1, 0.35);
  if (zit > 0) {
    // Wie zit, praat klein: de ellebogen blijven bij het lijf en de handen bewegen boven de schoot.
    const [r, l, in_] = [0.5 + 0.5 * maat, 1 - 0.5 * maat, 0.12 * golf(tijd, 0.7, eigen)];
    zetArm(p, POSE.armR, w * zit, 0.12 + 0.07 * r, -0.03, 0.5 + in_, 1.12 + 0.3 * r + 0.12 * tik, -0.35, 0.08 * tik, 0.5);
    zetArm(p, POSE.armL, w * zit, 0.12 + 0.07 * l, -0.03, 0.52 - in_, 1.12 + 0.3 * l - 0.12 * tik, -0.35, 0.06, 0.52);
  }
  p[POSE.rugDraai]! += w * 0.07 * golf(tijd, 1.4, eigen);
  p[POSE.rugBuig]! += w * -0.03 * maat;
  p[POSE.hoofdKnik]! += w * (0.05 * golf(tijd, 0.31, eigen) * maat - 0.02);
  p[POSE.hoofdRol]! += w * 0.06 * golf(tijd, 1.1, eigen * 3);
  p[POSE.hoofdDraai]! += w * 0.08 * golf(tijd, 0.9, eigen);
};

/** Knikt af en toe, met het hoofd iets schuin. */
const luisteren: Beweging = (p, w, tijd, eigen) => {
  const knikt = puls(golf(tijd, 1.05, eigen));
  p[POSE.hoofdKnik]! += w * (-0.2 * knikt * (0.5 + 0.5 * Math.sin(tijd * 8.5)));
  p[POSE.hoofdRol]! += w * (eigen > 0.5 ? 0.1 : -0.1);
  p[POSE.rugBuig]! += w * -0.035;
};

/** Vertreksein: de linkerarm recht omhoog, hand open, zodat de machinist het langs de trein ziet. */
export const seinen = (p: Pose, w: number, tijd: number) => {
  const deint = 0.03 * Math.sin(tijd * 2.6);
  zetArm(p, POSE.armL, w, 2.75 + deint, 0.05, 0.2, 0.16, 1.2, 0.05, 0.02);
  p[POSE.schouders]! += w * 0.012;
  p[POSE.rugRol]! += w * -0.05;
  p[POSE.rugBuig]! += w * 0.03;
};

/** Wanneer de fluit klinkt, in seconden na het begin van het gebaar: lang en dan kort, gelijk met het geluid. */
export const FLUITSTOTEN = [
  [0, 0.95],
  [1.12, 1.45],
] as const;

/** Tijdens het vertreksein ligt de fluit al klaar bij de mond, zodat hij meteen klinkt. */
export const fluitBijMond = (gebaar: Gebaar, sinds: number) =>
  (gebaar === 'fluiten' && sinds < 1.8) || (gebaar === 'zwaaien' && sinds > 0.8);
export const armOmhoog = (gebaar: Gebaar, sinds: number) => (gebaar === 'fluiten' && sinds < 1.7) || gebaar === 'zwaaien';

/** Blaast lang en kort. De ene hand is dan nog omhoog en de andere houdt de fluit vast; dat regelt `beweger.ts`. */
const fluiten: Beweging = (p, w, _tijd, _eigen, sinds) => {
  let blaast = 0;
  for (const [van, tot] of FLUITSTOTEN) blaast = Math.max(blaast, glij(van - 0.1, van + 0.04, sinds) * glij(tot + 0.12, tot, sinds));
  const hap = glij(-0.05, 0.1, sinds) * glij(0.3, 0.12, sinds);
  p[POSE.wangen]! += w * blaast;
  p[POSE.rugBuig]! += w * (0.05 * hap - 0.035 * blaast + 0.03);
  p[POSE.schouders]! += w * (0.012 * hap + 0.006 * blaast);
  p[POSE.hoofdKnik]! += w * (0.05 * hap - 0.03 * blaast);
};

const zwaaien: Beweging = (p, w, tijd, eigen, _sinds, dienst) => {
  // Een conducteur zwaait niet, maar geeft het vertreksein.
  if (dienst) return;
  const heen = Math.sin(tijd * 9 + eigen * 6);
  zetArm(p, POSE.armR, w, 0.35, 1.12, -1.25, 1.72 + 0.26 * heen, 0.1, 0.05, 0.08);
  naar(p, POSE.armR + 6, 0.22 * heen, w);
  p[POSE.rugRol]! += w * 0.05;
  p[POSE.hoofdRol]! += w * -0.06;
};

const telefoon: Beweging = (p, w, tijd, eigen) => {
  const duim = golf(tijd, 0.5, eigen) * 0.03;
  zetArm(p, POSE.armR, w, 0.4, -0.08, 0.5, 1.72 + duim, -1.35, 0.12, 0.85);
  naar(p, POSE.hoofdKnik, -0.42 + duim, w);
  naar(p, POSE.hoofdDraai, -0.1, w * 0.8);
  p[POSE.rugBuig]! += w * -0.06;
};

/** Maat van de koffiebeker in `kleding/spullen.ts`. */
const BEKER = sluitOm({ x: 0.036, y: 0.085, diep: 0.033, breed: 0.033 });

/** Hoe ver iemand met een slok of hap bezig is, van 0 tot 1: meteen aan het begin van het gebaar, en daarna af en toe. */
export const slokdeel = (tijd: number, eigen: number, sinds = 9) =>
  Math.max(glij(0.1, 0.65, sinds) * glij(1.9, 1.3, sinds), Math.min(1, puls(golf(tijd, 1.7, eigen)) * 1.6));

const koffie: Beweging = (p, w, tijd, eigen, sinds) => {
  const slok = slokdeel(tijd, eigen, sinds);
  zetArm(p, POSE.armR, w, 0.3 + 0.52 * slok, -0.02 + 0.12 * slok, 0.4 + 0.22 * slok, 1.36 + 0.74 * slok, 0, 0.05 + 0.12 * slok, 0.95);
  zetVingers(p, false, BEKER, w);
  p[POSE.hoofdKnik]! += w * 0.13 * slok;
};

const kijken: Beweging = (p, w, tijd, eigen, sinds, dienst) => {
  if (dienst) {
    // Langs de hele trein: eerst links, dan rechts, telkens even stil.
    const langs = Math.tanh(3.2 * Math.sin(sinds * 1.35 + 0.5));
    p[POSE.hoofdDraai]! += w * 0.98 * langs;
    p[POSE.rugDraai]! += w * 0.4 * langs;
    p[POSE.rugBuig]! += w * -0.04;
    return;
  }
  const om = Math.tanh(2.2 * golf(tijd, 1.6, eigen));
  p[POSE.hoofdDraai]! += w * 0.55 * om;
  p[POSE.rugDraai]! += w * 0.22 * om;
  p[POSE.hoofdKnik]! += w * 0.1 * (0.6 + golf(tijd, 2.3, eigen));
};

export const GEBAREN: Partial<Record<Gebaar, Beweging>> = {
  praten, luisteren, zwaaien, telefoon, koffie, kijken, wachten, fluiten, klappen,
};
