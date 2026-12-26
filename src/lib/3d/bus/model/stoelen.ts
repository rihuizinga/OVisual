import { doos, profiel, stang, zacht, type Drie, type Verf, type Vorm } from '../../station/basis/vormen';
import { ACHTERVLOER, VLOER } from './maten';

export interface Busstoel {
  x: number;
  z: number;
  /** Vloer onder je voeten als je er zit; op een wielkast is dat hoger. */
  vloer: number;
}

const [RAAM, GANG] = [0.97, 0.52];
/** Boven op de wielkast zit je hoger. */
const WIELKAST = 0.62;
const ZIT = 0.44;

const paar = (kant: 1 | -1, z: number, vloer: number): Busstoel[] => [{ x: kant * RAAM, z, vloer }, { x: kant * GANG, z, vloer }];

/** Alle zitplaatsen kijken vooruit. Rechts is plus; het vak tegenover de tweede deur is voor rolstoelen en kinderwagens. */
export const STOELEN: readonly Busstoel[] = [
  ...paar(-1, 2.95, WIELKAST), ...paar(1, 2.95, WIELKAST),
  ...paar(-1, 3.95, VLOER), ...paar(1, 3.85, VLOER),
  ...[7.15, 7.95, 8.72].flatMap((z) => [...paar(-1, z, ACHTERVLOER), ...paar(1, z, ACHTERVLOER)]),
  ...[-RAAM, -GANG, 0, GANG, RAAM].map((x) => ({ x, z: 9.45, vloer: ACHTERVLOER })),
];

const STOF: Verf = { kleur: '#1d3b63', ruw: 0.95 };
const KUSSEN: Verf = { kleur: '#b3282d', ruw: 0.95 };
const SCHAAL: Verf = { kleur: '#3a3f45', ruw: 0.6 };
export const GEEL: Verf = { kleur: '#e8b21a', ruw: 0.35 };

/** Eén stoel: schaal, zitting, rug en een greep aan de bovenkant. De zitting ligt op `ZIT` boven de vloer. */
function stoel({ x, z, vloer }: Busstoel): Vorm[] {
  const zit = vloer + ZIT;
  const plek = (dx: number, y: number, dz: number): Drie => [x + dx, y, z + dz];
  return [
    zacht([0.42, 0.07, 0.42], plek(0, zit - 0.07, -0.02), STOF, 0.03),
    profiel([[0.14, 0.03], [0.25, 0.7], [0.31, 0.7], [0.34, 0.68], [0.2, 0.03]], 0.41, plek(0, zit, 0), STOF),
    profiel([[0.2, -0.04], [0.34, 0.74], [0.38, 0.72], [0.24, -0.04]], 0.43, plek(0, zit, 0), SCHAAL),
    zacht([0.3, 0.13, 0.03], [x, zit + 0.53, z + 0.235], KUSSEN, 0.012, { draai: [12, 0, 0] }),
    stang(plek(-0.17, zit + 0.75, 0.355), plek(0.17, zit + 0.75, 0.355), 0.014, GEEL, 5),
    doos([0.05, ZIT - 0.07, 0.3], plek(0, vloer, 0.02), SCHAAL),
  ];
}

export const bouwStoelen = (): Vorm[] => STOELEN.flatMap(stoel);
