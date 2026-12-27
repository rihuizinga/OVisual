import { Bouwsel } from '../vorm/bouwsel';
import { GEZICHT, HOOFD } from '../vorm/hoofd';
import { BOT, vast } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { streng } from '../vorm/streng';
import { glij, tast, type V3 } from '../vorm/veld';

const HOOFDVAST = { stof: STOF.baard, weeg: vast(BOT.hoofd), beide: true };
/** Op het gezicht, `los` meter ervoor; y is gemeten vanaf het midden van het hoofd. */
const opGezicht = (x: number, y: number, los: number): V3 =>
  [x, HOOFD[1] + y, -tast(GEZICHT, [x, HOOFD[1] + y, 0], [0, 0, -1], 0.17) - los];

/** Een brons kijkt alleen als je de blik kunt zien: een oogbol met iris, en leden en wenkbrauwen die schaduw geven. */
function ogen(bouw: Bouwsel, [rond, rijen]: readonly [number, number]) {
  const [mx, my] = [0.0325, -0.001];
  const lid = (hoog: number, los: number) => (t: number) =>
    opGezicht(mx + 0.0175 * Math.cos(Math.PI * t), my + hoog * Math.sin(Math.PI * t), los);
  streng(bouw, lid(0.0098, 0.0012), (t) => 0.0014 + 0.0016 * Math.sin(Math.PI * t), [rond, rijen], HOOFDVAST);
  streng(bouw, lid(-0.0082, 0.0004), (t) => 0.0009 + 0.0009 * Math.sin(Math.PI * t), [rond, rijen], HOOFDVAST);
  const wenkbrauw = (t: number) => opGezicht(0.0135 + 0.041 * t, 0.0225 + 0.0055 * Math.sin(Math.PI * Math.min(1, t * 1.25)), 0.0004);
  streng(bouw, wenkbrauw, (t) => 0.0036 * (1 - 0.6 * t), [rond, rijen], HOOFDVAST);
  const iris = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const straal = [0.0074, 0.0062, 0.0046, 0.0034][Math.round(v * 3)]!;
    const los = [0, 0.0016, 0.0014, -0.0012][Math.round(v * 3)]!;
    return opGezicht(mx + Math.cos(a) * straal, my + 0.0008 + Math.sin(a) * straal, los);
  };
  bouw.lap({ kolommen: rijen + 2, rijen: 3, punt: iris, plat: true }, { ...HOOFDVAST, groei: 0 });
}

/** Volle snor en een korte puntbaard aan de kin. */
function snorEnBaard(bouw: Bouwsel, [rond, rijen]: readonly [number, number]) {
  const krul = (t: number) => -0.05 - 0.013 * Math.sin(Math.PI * 0.6 * t) + 0.004 * glij(0.75, 1, t);
  const snor = (t: number) => opGezicht(0.001 + 0.037 * t, krul(t), 0.0018);
  streng(bouw, snor, (t) => 0.0098 * Math.min(1, 0.7 + t * 2) * (1 - 0.75 * t * t), [rond + 2, rijen], HOOFDVAST);
  // Langs de mondhoeken loopt de snor door in de baard.
  const langs = (t: number) => opGezicht(0.034 - 0.017 * t * t, -0.056 - 0.034 * t, 0.0006);
  streng(bouw, langs, (t) => 0.0062 + 0.004 * t, [rond + 1, rijen], HOOFDVAST);
  // Breed onder de lip, tegen de kin aan, en smal onderaan, met strengen.
  const punt = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const y = -0.074 - 0.064 * v;
    const breed = (0.031 * (1 - v) ** 0.65 + 0.002) * (0.6 + 0.4 * glij(0, 0.25, v)) * (1 + 0.07 * Math.sin(a * 7));
    return [Math.sin(a) * breed, HOOFD[1] + y, -0.077 - 0.008 * v - Math.cos(a) * breed * 0.72];
  };
  bouw.lap({ kolommen: rijen * 2 + 2, rijen, punt }, { ...HOOFDVAST, beide: false });
}

/** Wat een mens in kleur heeft en een beeld in vorm: ogen, wenkbrauwen, snor en baard. */
export function gelaat(fijn: boolean): Bouwsel {
  const bouw = new Bouwsel();
  const vakken = fijn ? ([5, 10] as const) : ([3, 5] as const);
  ogen(bouw, vakken);
  snorEnBaard(bouw, vakken);
  return bouw;
}
