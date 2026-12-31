import { OOG_M } from './maten';

/** Het vel waarop we tekenen wat je vanaf de kijkplek ziet. `x` is 0 recht vooruit, `y` is 0 op de horizon en loopt naar beneden. */
export const VEL = { links: -1000, boven: 118, breed: 2000, hoog: 735 } as const;
/** Zoveel punten op het vel is iets van een meter op een meter afstand. */
const SCHERP = 1088;

export type Vlek = readonly [x: number, y: number];

/** Van het vel naar de straat, in meters vanaf de kijkplek: x naar rechts, z naar je toe. */
export function naarGrond(x: number, y: number): [x: number, z: number] {
  const ver = (SCHERP * OOG_M) / y;
  return [(x * ver) / SCHERP, -ver];
}

/** Van de put naar het vel: `x` naar rechts, `diep` onder de straat, `ver` van je af. */
export const opVel = (x: number, diep: number, ver: number): Vlek => [(SCHERP * x) / ver, (SCHERP * (OOG_M + diep)) / ver];

/** De put: de voorrand, de achterkant, en de helft van de breedte; achterin iets smaller. */
export const PUT = { voor: 2.31, achter: 9.5, half: 1.95, halfAchter: 1.68 } as const;
export const wandX = (ver: number) =>
  PUT.half + ((PUT.halfAchter - PUT.half) * (ver - PUT.voor)) / (PUT.achter - PUT.voor);

export type Stift = CanvasRenderingContext2D;

export function vul(stift: Stift, punten: readonly Vlek[], kleur: string | CanvasGradient) {
  stift.beginPath();
  punten.forEach(([x, y]) => stift.lineTo(x, y));
  stift.closePath();
  stift.fillStyle = kleur;
  stift.fill();
}
