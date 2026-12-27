import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { GEVEL_Y } from '../plan';

/**
 * Het gevouwen dak van het stadskantoor, gemeten in de 3D Basisvoorziening van het Kadaster (pand 0503100000034152).
 * Elk vlak is `a * v + b * u + c`, in meters boven de straat; het laagste vlak telt. Dat wijkt gemiddeld 14 centimeter af.
 */
export const DAKVLAKKEN: readonly (readonly [a: number, b: number, c: number])[] = [
  [0, -0.001, 20.68],
  [-0.208, -0.004, 22.13],
  [-0.055, 0.219, 33.68],
  [-0.022, -0.307, 21.17],
  [0.217, -0.001, 28.99],
  [0.04, -0.315, 22.56],
  [0.344, -0.219, 33.87],
  [0.001, 0.142, 29.08],
  [0.262, 0.015, 31.38],
  [0.575, 0.136, 50.03],
  [-0.411, 0.097, 28.52],
  [-0.271, 0.242, 36.08],
];

/** Boven de overstek zit eerst een donkere strook van ongeveer 0,9 meter; daarna begint het glas van de verdiepingen. */
export const PATIO_Y = GEVEL_Y + 0.9;

/** Omtrek van het gebouw boven de hal, zonder uitsparingen. */
export const DAKRAND: Punt[] = [
  [-37.3, -85.3], [-1.9, -99.8], [12.4, -64.7], [17.2, -44], [25.5, -8.8], [31.1, 15.4],
  [-15.6, 15.3], [-46.3, 27.9], [-55.1, -9.9], [-43.3, -57.5], [-38.3, -81],
];

/** Dezelfde omtrek met de vier uitsparingen die tot aan de gevel open zijn. */
export const DAK: Punt[] = [
  [-37.3, -85.3], [-1.9, -99.8],
  [6.8, -78.5], [-18.5, -79.2], [-18.5, -72.5], [9.2, -72.5],
  [12.4, -64.7],
  [16.8, -45.6], [-18.5, -46.5], [-18.5, -40.5], [18, -40.5],
  [24.4, -13.4], [-17.5, -14.6], [-17.5, -1], [11.5, -1], [11.5, -7.5], [25.8, -7.5],
  [31.1, 15.4], [-15.6, 15.3], [-46.3, 27.9], [-55.1, -9.9],
  [-51.4, -24.7], [-25.5, -24.7], [-26, -30.5], [-42.5, -30], [-42.5, -28.5], [-50.5, -28.5],
  [-43.6, -56.2], [-41, -53.7], [-26.8, -57.2], [-28, -63], [-42.8, -60],
  [-38.3, -81],
];
/** De uitsparing die helemaal binnen het dak ligt. */
export const DAKGAT: Punt[] = [[-38.5, 1], [-32, 1], [-32.3, 5.5], [-31.5, 9.5], [-42.5, 9.5], [-42.5, 6], [-39, 5.5]];

/** Hoogte van een gewone laag ramen. */
export const LAAG_M = 3.4;
/**
 * Zoveel lagen ramen heeft een gevel van a naar b: drie aan de hoge kant (NS Delft), en twee hogere waar het dak naar de hoek zakt
 * (Gemeente Delft). Dat komt van foto's van de eigenaar; in de hoge binnenhoven, waar geen foto van is, rekenen we met vier.
 */
export function raamlagen(a: Punt, b: Punt): number {
  const hoog = (dakhoogte(a) + dakhoogte(b)) / 2;
  if (hoog < 15.2) return 2;
  return hoog > 18.5 ? 4 : 3;
}

type Rand = readonly [Punt, Punt];
const randen = (rond: readonly Punt[]): Rand[] => rond.map((a, i) => [a, rond[(i + 1) % rond.length]!]);
/** Afstand van een punt tot de lijn door een rand. */
const naast = ([a, b]: Rand, [v, u]: Punt) =>
  Math.abs((b[0] - a[0]) * (u - a[1]) - (b[1] - a[1]) * (v - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
/** De buitengevel loopt ook voor een uitsparing langs door: op foto's van de eigenaar zit daar geen gat. */
export const BUITENRANDEN = randen(DAKRAND);
/** Alleen de wanden van de uitsparingen zelf, achter die gevel. */
export const BINNENRANDEN = randen(DAK).filter((rand) => !BUITENRANDEN.some((buiten) => rand.every((punt) => naast(buiten, punt) < 0.3)));

const opVlak = (i: number, [v, u]: Punt) => DAKVLAKKEN[i]![0] * v + DAKVLAKKEN[i]![1] * u + DAKVLAKKEN[i]![2];

/** Welk vlak hier het dak is. */
export function dakvlak(punt: Punt): number {
  let laagste = 0;
  for (let i = 1; i < DAKVLAKKEN.length; i++) if (opVlak(i, punt) < opVlak(laagste, punt)) laagste = i;
  return laagste;
}
export const dakhoogte = (punt: Punt): number => opVlak(dakvlak(punt), punt);

/** Houdt van een bol stuk alleen het deel over waar vlak `i` niet boven vlak `j` ligt. */
function snij(stuk: readonly Punt[], i: number, j: number): Punt[] {
  const over = (punt: Punt) => opVlak(j, punt) - opVlak(i, punt);
  return stuk.flatMap((a, k) => {
    const b = stuk[(k + 1) % stuk.length]!;
    const [da, db] = [over(a), over(b)];
    const uit: Punt[] = da >= 0 ? [a] : [];
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      uit.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return uit;
  });
}

/** Het dak in bolle stukken, elk helemaal op één vlak. */
export function dakstukken(): { vlak: number; stuk: Punt[] }[] {
  const naar = ([v, u]: Punt) => new THREE.Vector2(v, u);
  const [rand, gat] = [DAK.map(naar), DAKGAT.map(naar)];
  if (THREE.ShapeUtils.isClockWise(rand)) rand.reverse();
  if (!THREE.ShapeUtils.isClockWise(gat)) gat.reverse();
  const punten = [...rand, ...gat];
  return THREE.ShapeUtils.triangulateShape(rand, [gat]).flatMap((hoeken) => {
    const driehoek = hoeken.map((k): Punt => [punten[k!]!.x, punten[k!]!.y]);
    return DAKVLAKKEN.map((_, vlak) => ({
      vlak, stuk: DAKVLAKKEN.reduce<Punt[]>((stuk, _ander, j) => (j === vlak ? stuk : snij(stuk, vlak, j)), driehoek),
    })).filter(({ stuk }) => stuk.length > 2);
  });
}

/** Deelt een rand in stukken van hooguit `lengte`, en ook precies waar het dak knikt, zodat de gevel overal aansluit. */
export function verdeelRand(a: Punt, b: Punt, lengte: number): Punt[] {
  const op = (t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const stappen = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / lengte));
  const plekken = Array.from({ length: stappen + 1 }, (_, i) => i / stappen);
  for (let i = 0; i < stappen; i++) {
    let [van, tot] = [plekken[i]!, plekken[i + 1]!];
    const begin = dakvlak(op(van));
    if (begin === dakvlak(op(tot))) continue;
    for (let k = 0; k < 24; k++) {
      const midden = (van + tot) / 2;
      if (dakvlak(op(midden)) === begin) van = midden;
      else tot = midden;
    }
    plekken.push(van);
  }
  return plekken.toSorted((x, y) => x - y).map(op);
}
