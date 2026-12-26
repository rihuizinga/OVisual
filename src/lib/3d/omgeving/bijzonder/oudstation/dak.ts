import type { Dakkapel, Deel } from './maten';
import type { Lokaal, Tekenblad } from './teken';

/** Zover steekt de stenen goot buiten de muur. */
const GOOT_M = 0.35;

/** Goot rondom, steile leien aan vier kanten en daarboven flauw zink tot de nok. */
export function tekenDak(blad: Tekenblad, { u, v, goot, leien, inspring, nok }: Deel) {
  const [u1, u2, v1, v2] = [u[0] - GOOT_M, u[1] + GOOT_M, v[0] - GOOT_M, v[1] + GOOT_M];
  blad.doos([u1, u2], [v1, v2], [goot - 0.45, goot], 'steen', true);
  const [a1, a2, b1, b2] = [u[0] + inspring, u[1] - inspring, v[0] + inspring, v[1] - inspring];
  // De nok loopt langs de langste kant; aan de uiteinden blijft een schuin vlak over.
  const half = Math.min(a2 - a1, b2 - b1) / 2;
  const langs = a2 - a1 >= b2 - b1;
  const nokken: [Lokaal, Lokaal] = langs
    ? [[a1 + half, (b1 + b2) / 2, nok], [a2 - half, (b1 + b2) / 2, nok]]
    : [[(a1 + a2) / 2, b1 + half, nok], [(a1 + a2) / 2, b2 - half, nok]];
  const [n1, n2] = nokken;
  const kanten: readonly [Lokaal, Lokaal, Lokaal, Lokaal, Lokaal, Lokaal, Lokaal][] = [
    [[u1, v2, goot], [u2, v2, goot], [a2, b2, leien], [a1, b2, leien], [0, 1, 0.5], n1, n2],
    [[u1, v1, goot], [u2, v1, goot], [a2, b1, leien], [a1, b1, leien], [0, -1, 0.5], n1, langs ? n2 : n1],
    [[u1, v1, goot], [u1, v2, goot], [a1, b2, leien], [a1, b1, leien], [-1, 0, 0.5], n1, langs ? n1 : n2],
    [[u2, v1, goot], [u2, v2, goot], [a2, b2, leien], [a2, b1, leien], [1, 0, 0.5], langs ? n2 : n1, n2],
  ];
  for (const [onderA, onderB, bovenB, bovenA, naar, nokA, nokB] of kanten) {
    blad.vlak([onderA, onderB, bovenB, bovenA], 'leien', naar);
    const voor = !langs && naar[1] === 1;
    blad.vlak([bovenA, bovenB, voor ? n2 : nokB, voor ? n2 : nokA], 'zink', [naar[0], naar[1], 3]);
  }
}

/** Dakkapel met een puntdakje: van steen met een boograam, of klein en van hout. */
export function tekenDakkapel(blad: Tekenblad, { kant, midden, gevel, onder, breed, hoog, steen }: Dakkapel) {
  const uit = kant === 'voor' ? 1 : -1;
  const [links, rechts, achter] = [midden - breed / 2, midden + breed / 2, gevel - uit * 2.6];
  const [schouder, punt] = [onder + hoog * 0.68, onder + hoog];
  const stof = steen ? 'steen' : 'zink';
  blad.vlak([[links, gevel, onder], [rechts, gevel, onder], [rechts, gevel, schouder], [links, gevel, schouder]], stof, [0, uit, 0]);
  blad.vlak([[links, gevel, schouder], [rechts, gevel, schouder], [midden, gevel, punt], [midden, gevel, punt]], stof, [0, uit, 0]);
  for (const [zij, kantU] of [[links, -1], [rechts, 1]] as const) {
    blad.vlak([[zij, gevel, onder], [zij, achter, onder], [zij, achter, schouder], [zij, gevel, schouder]], 'leien', [kantU, 0, 0]);
    const rand = zij + kantU * 0.12;
    const [voor, laag] = [gevel + uit * 0.15, schouder - 0.08];
    blad.vlak([[rand, voor, laag], [rand, achter, laag], [midden, achter, punt], [midden, voor, punt]], 'leien', [kantU, 0, 1]);
  }
  const maat = { breed: breed * 0.5, hoog: hoog * 0.55 };
  tekenRaam(blad, { uit, gevel: gevel + uit * 0.03, midden, onder: onder + 0.25, ...maat, langsU: true, hout: !steen });
}

interface Raamplek {
  /** Naar welke kant het raam kijkt, langs `v` of langs `u`. */
  uit: number;
  langsU: boolean;
  gevel: number;
  midden: number;
  onder: number;
  breed: number;
  hoog: number;
  /** Houten lijst in plaats van steen. */
  hout?: boolean;
}

/** Zoveel steen tekent de grafische kaart rond het glas. */
const LIJST_M = 0.26;

/** Boograam met een stenen lijst; de grafische kaart tekent boog, lijst en roeden. */
export function tekenRaam(blad: Tekenblad, { uit, langsU, gevel, midden, onder, breed, hoog, hout }: Raamplek) {
  const [half, top] = [breed / 2 + LIJST_M, hoog + LIJST_M];
  const hoeken = [[-half, -0.14], [half, -0.14], [half, top], [-half, top]] as const;
  const plek = ([x, y]: readonly [number, number]): Lokaal => (langsU ? [midden + x, gevel, onder + y] : [gevel, midden + x, onder + y]);
  // Alles in één getal: welke lamp erachter hangt, decimeters breed maal honderd, en meters hoog.
  const lamp = hout ? 10 : Math.floor(Math.abs(Math.sin(midden * 12.9 + gevel * 4.1 + onder * 7.7)) * 10);
  const maat = lamp * 10_000 + Math.round(breed * 10) * 100 + hoog;
  blad.vlak([plek(hoeken[0]), plek(hoeken[1]), plek(hoeken[2]), plek(hoeken[3])], 'raam', langsU ? [0, uit, 0] : [uit, 0, 0], hoeken, maat);
}
