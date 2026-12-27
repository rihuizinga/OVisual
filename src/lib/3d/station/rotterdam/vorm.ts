import {
  DIK_M, GROOT, HOEK, KAP, LAAG, opKap, STEILE_WAND, STRAAT_NAP, STROOK, VOORGEVEL, WESTGEVEL, type Helling,
} from '../../omgeving/bijzonder/rotterdam/maten';
import type { Punt } from '../../spoor/spoorpad';
import type { Drie } from '../basis/vormen';

/**
 * De hal van Rotterdam Centraal van binnen, in meters vanaf het stationspunt: x oost, y boven de straat, z zuid.
 * Het plafond hangt overal even ver onder het gemeten dak. Welke kant de latten op lopen is naar foto's van de eigenaar geschat.
 */
export type Hoogte = Helling;

const onder = (dak: Hoogte): Hoogte => (x, z) => dak(x, z) - DIK_M - STRAAT_NAP;
export const PLAFOND = { groot: onder(GROOT), laag: onder(LAAG), strook: onder(STROOK), plat: onder(() => KAP.dak) } as const;

const plek = ([x, , z]: Drie): Punt => [x, z];
export const NOK = plek(HOEK.nok);
const [VOOR_WEST, VOOR_OOST] = VOORGEVEL;
const [WEST_NOORD, WEST_MIDDEN, WEST_ZUID] = WESTGEVEL;
const [KNIK, SCHOUDER, ACHTER] = [plek(HOEK.knikOost), plek(HOEK.schouder), plek(HOEK.achterOost)];

/** Snijpunt van de lijnen door a en b, en door c en d. */
export function kruising([ax, az]: Punt, [bx, bz]: Punt, [cx, cz]: Punt, [dx, dz]: Punt): Punt {
  const [ux, uz, wx, wz] = [bx - ax, bz - az, dx - cx, dz - cz];
  const t = ((cx - ax) * wz - (cz - az) * wx) / (ux * wz - uz * wx);
  return [ax + ux * t, az + uz * t];
}

/** Hier loopt de vouw tussen de grote zijde en de strook door de westgevel. */
export const VOUW = kruising(NOK, plek(HOEK.voet), WEST_MIDDEN, WEST_ZUID);
/** Hier komt de nok bij de voorgevel uit. */
export const NOK_VOOR = kruising(NOK, plek(HOEK.punt), VOOR_WEST, VOOR_OOST);
/** Zover naar het noorden loopt de hal, tot vlak voor het laatste perron. */
const [NOORD_WEST, NOORD_OOST] = [opKap(112, 150), opKap(KAP.lang, 150)];

export interface Plafonddeel {
  naam: 'groot' | 'laag' | 'strook' | 'plat' | 'wand';
  /** Hoeken op volgorde; elk volgend paar maakt met de eerste hoek een driehoek. */
  hoeken: readonly Drie[];
  /** Punt waar de latten naartoe lopen, gezien vanaf de eerste hoek. */
  naar: Drie;
}

const op = (naam: keyof typeof PLAFOND, punten: readonly Punt[], [nx, nz]: Punt): Plafonddeel => {
  const hoog = PLAFOND[naam];
  return { naam, hoeken: punten.map(([x, z]): Drie => [x, hoog(x, z), z]), naar: [nx, hoog(nx, nz), nz] };
};

/** De steile houten wand onder de nok: van het hoge plafond omlaag naar de lage zijde. */
const [nokHoog, voorHoog, voorLaag] = [
  PLAFOND.groot(...NOK), PLAFOND.groot(...NOK_VOOR), PLAFOND.laag(...NOK_VOOR),
];
export const HOUTWAND: Plafonddeel = {
  naam: 'wand',
  hoeken: [[NOK[0], nokHoog, NOK[1]], [NOK_VOOR[0], voorHoog, NOK_VOOR[1]], [NOK_VOOR[0], voorLaag, NOK_VOOR[1]]],
  naar: [NOK_VOOR[0], (voorHoog + voorLaag) / 2, NOK_VOOR[1]],
};

export const DELEN: readonly Plafonddeel[] = [
  op('groot', [NOK, VOUW, VOOR_WEST, NOK_VOOR], VOOR_WEST),
  op('strook', [NOK, WEST_NOORD, WEST_MIDDEN, VOUW], WEST_MIDDEN),
  op('laag', [NOK, NOK_VOOR, STEILE_WAND.eind, SCHOUDER, KNIK], KNIK),
  op('plat', [NOK, KNIK, ACHTER, NOORD_OOST, NOORD_WEST, WEST_NOORD], NOORD_WEST),
  HOUTWAND,
];

/** De vloer binnen de gevels. */
export const VLOER: readonly Punt[] = [
  WEST_NOORD, WEST_MIDDEN, WEST_ZUID, VOOR_OOST, STEILE_WAND.eind, SCHOUDER, KNIK, ACHTER, NOORD_OOST, NOORD_WEST,
];

/** Opening in de vloer naar de metro: om de trappen heen die de kaart daar naar beneden tekent. */
export const METRO_GAT: readonly Punt[] = [[45, 81], [58.5, 76.5], [63.5, 93.5], [50, 98]];

export interface Gevel {
  lijn: readonly [Punt, Punt];
  top: Hoogte;
  /** Aantal vakken tussen de stijlen. */
  vakken: number;
}

export const GEVELS: readonly Gevel[] = [
  { lijn: [WEST_ZUID, NOK_VOOR], top: PLAFOND.groot, vakken: 18 },
  { lijn: [WEST_NOORD, WEST_MIDDEN], top: PLAFOND.strook, vakken: 6 },
  { lijn: [WEST_MIDDEN, VOUW], top: PLAFOND.strook, vakken: 10 },
  { lijn: [VOUW, WEST_ZUID], top: PLAFOND.groot, vakken: 2 },
  { lijn: [NOK_VOOR, STEILE_WAND.eind], top: PLAFOND.laag, vakken: 5 },
  { lijn: [STEILE_WAND.eind, SCHOUDER], top: PLAFOND.laag, vakken: 1 },
  { lijn: [SCHOUDER, KNIK], top: PLAFOND.laag, vakken: 16 },
  { lijn: [KNIK, ACHTER], top: PLAFOND.plat, vakken: 4 },
];
