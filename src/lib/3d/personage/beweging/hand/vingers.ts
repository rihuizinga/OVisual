import { naar, POSE, type Pose } from '../pose';

/** Hoe ver de hand dicht is: kneukels, vingertoppen en duim, in radialen. */
export interface Vingers {
  knokkels: number;
  toppen: number;
  duim: number;
}
/** Een losse, ontspannen hand. */
export const OPEN: Vingers = { knokkels: 0.3, toppen: 0.4, duim: 0 };

/** Zo verdeelt één kromming zich over de gewrichten. */
export const VERDEEL = { knokkels: 0.62, toppen: 0.85, duim: 0.55 } as const;

/** Van het midden van de hand tot de huid van de palm. */
export const HUID = 0.014;

/** De hand van opzij: x van de palm af, y van pols naar vingertop. Maten in meters, vanaf de pols. */
const [KNOK, LID, TOP, DUIM, DUIMLENGTE] = [0.09, 0.042, 0.042, 0.02, 0.078];
const [VINGERDIK, DUIMDIK] = [0.0085, 0.0115];

interface Doorsnede {
  /** Midden van het ding, gezien vanaf de pols. */
  x: number;
  y: number;
  /** Halve maten: van de palm af, en langs de vingers. */
  diep: number;
  breed: number;
}

/** Afstand tot een rechthoek met ronde hoeken; binnenin negatief. */
function ver({ x, y, diep, breed }: Doorsnede, px: number, py: number): number {
  const rond = Math.min(diep, breed) * 0.85;
  const dx = Math.abs(px - x) - diep + rond;
  const dy = Math.abs(py - y) - breed + rond;
  return Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy)) - rond;
}

/** Raakt een lid van een vinger het ding? Het lid begint in (x, y) en wijst onder `hoek` naar de palm toe. */
function raakt(ding: Doorsnede, x: number, y: number, hoek: number, lengte: number, dik: number, vanaf = 0.3): boolean {
  for (let t = vanaf; t <= 1.001; t += 0.1) {
    if (ver(ding, x + Math.sin(hoek) * lengte * t, y + Math.cos(hoek) * lengte * t) < dik) return true;
  }
  return false;
}

/** Sluit de hand om een ding: elk lid buigt tot het raakt, en de duim komt er vanaf de andere kant overheen. */
export function sluitOm(ding: Doorsnede): Vingers {
  let knokkels = -0.25;
  while (knokkels < 1.45 && !raakt(ding, 0, KNOK, knokkels + 0.04, LID, VINGERDIK)) knokkels += 0.04;
  const [x, y] = [Math.sin(knokkels) * LID, KNOK + Math.cos(knokkels) * LID];
  let toppen = 0;
  while (toppen < 1.7 && !raakt(ding, x, y, knokkels + toppen + 0.04, TOP, VINGERDIK)) toppen += 0.04;
  let duim = 1.35;
  while (duim > 0 && !raakt(ding, 0.003, DUIM, duim - 0.04, DUIMLENGTE, DUIMDIK)) duim -= 0.04;
  return { knokkels, toppen, duim };
}

/** Legt de vingers van één hand voor een deel `w` in deze stand. */
export function zetVingers(p: Pose, links: boolean, { knokkels, toppen, duim }: Vingers, w: number) {
  const kromming = knokkels / VERDEEL.knokkels;
  naar(p, (links ? POSE.armL : POSE.armR) + 7, kromming, w);
  naar(p, links ? POSE.topL : POSE.topR, toppen - kromming * VERDEEL.toppen, w);
  naar(p, links ? POSE.duimL : POSE.duimR, duim - Math.max(0, kromming - 0.5) * VERDEEL.duim, w);
}
