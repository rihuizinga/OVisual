import { klem } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../../../wereld/typen';
import { BAL_Z, ENKEL_Y, HEUP, HIEL_Z } from '../../vorm/skelet';
import { glij, type V3 } from '../../vorm/veld';
import type { Aard } from '../aard';
import { gangtempo, schrede, staandeel } from '../lopen/tempo';
import { grijp } from '../hand/grijpen';
import { ARM, mengPose, naar, POSE, POSE_MAAT, VOET, zetArm, type Pose } from '../pose';
import { leesStand, VERDER_MS, type Standen } from './baan';
import { LANDT, LIJF, LINKS, LOS, RECHTS, STAP } from './standen';

/** Over een dicht poortje springen. `springOver` zegt waar iemand dan is. */
export interface Sprong {
  /** Van 0 tot 1. */
  voortgang: number;
  /** Midden van het poortje, op de vloer. */
  midden: Pick<Plaats, 'x' | 'z'>;
  /** Bovenkant van het deurtje boven de vloer, in meters. */
  hoog: number;
}

/** Zoveel komt een voet hooguit achter het lijf voordat hij los moet. */
const ACHTER = 0.4;
/** De linkerhand steunt vlak boven het deurtje, plat en met de vingers naar voren. */
/** De elleboog blijft boven het deurtje. */
const ELLEBOOG: V3 = [1, 0.35, 0.5];
const HAND = { x: -0.24, op: 0.03, onderarm: 1.35, pols: 1.2 } as const;
const heup = (voet: number) => (voet === POSE.voetL ? -HEUP[0] : HEUP[0]);
const rolVan = (voet: number) => (voet === POSE.voetL ? POSE.rolL : POSE.rolR);
const loopt = new Float32Array(POSE_MAAT);

export type Springer = ReturnType<typeof maakSpringer>;
export const maakSpringer = () => ({
  /** Hoe ver iemand is; onder nul springt hij niet. */
  t: -1,
  nieuw: false,
  /** Hoe ver het lijf voorbij het midden is, en opzij; in de maat van het lijf, net als de hoogte van het poortje. */
  ver: 0,
  zij: 0,
  hoog: 1,
  /** Hoe iemand stond of liep toen de sprong begon, en waar toen. */
  van: new Float32Array(POSE_MAAT),
  begin: 0,
  /** Zet rechts nog een pas voor de afzet? */
  pas: true,
  /** Wanneer de voet die het verst achter staat los moet. */
  los: 0,
  /** Lengte van iemands pas ten opzichte van gemiddeld, en van zijn lijf. */
  aard: 1,
  schaal: 1,
});

export function volgSprong(s: Springer, h: Stand & { sprong?: Sprong }, schaal: number, aard: Aard) {
  s.nieuw = h.sprong !== undefined && s.t < 0;
  if (!h.sprong) {
    s.t = -1;
    return;
  }
  const { voortgang, midden, hoog } = h.sprong;
  const [c, d] = [Math.cos(h.hoek), Math.sin(h.hoek)];
  const [dx, dz] = [h.x - midden.x, h.z - midden.z];
  s.t = klem(voortgang, 0, 1);
  s.ver = (dx * d - dz * c) / schaal;
  s.zij = (dx * c + dz * d) / schaal;
  s.hoog = hoog / schaal;
  s.schaal = schaal;
  s.aard = aard.pas;
}

export const tempoNa = (s: Springer) => gangtempo(VERDER_MS, s.schaal);
/** Na de landing hangt de pas af van waar het lijf is: zo blijft de voet op de grond precies liggen. */
export function faseNa(s: Springer): number {
  const [tempo, ver] = [tempoNa(s), Math.max(s.ver, LANDT.ver / s.schaal - 0.15)];
  const deel = 0.5 + (ver - LANDT.ver / s.schaal) / (schrede(tempo) * s.aard * staandeel(tempo));
  return (deel * staandeel(tempo) + 0.5) % 1;
}

/** Een voet die om zijn bal of hiel kantelt: hoeveel de enkel dan hoger is, en verder naar achteren. */
const rol = { y: 0, z: 0 };
function kantel(hoek: number) {
  const punt = hoek > 0 ? HIEL_Z : BAL_Z;
  rol.y = ENKEL_Y * Math.cos(hoek) + punt * Math.sin(hoek);
  rol.z = punt + ENKEL_Y * Math.sin(hoek) - punt * Math.cos(hoek);
}

/** Onthoudt waar de voeten staan, en kiest wie de eerste pas zet: wie in de lucht is, of anders wie achter staat. */
function begin(s: Springer, p: Pose) {
  s.van.set(p);
  s.begin = s.ver;
  s.los = LOS.rechts;
  const [links, rechts] = [POSE.voetL, POSE.voetR].map((voet) => {
    kantel(p[voet + VOET.kantel]!);
    return { zweeft: p[voet + VOET.y]! > rol.y + 0.01, z: p[voet + VOET.z]! };
  });
  s.pas = links!.zweeft === rechts!.zweeft ? rechts!.z >= links!.z - 0.02 : rechts!.zweeft;
}

/** Een voet die blijft staan. Komt hij achter het lijf, dan gaat de hiel omhoog. */
function zetStaand(s: Springer, p: Pose, voet: number, ver: number, x: number, eerst: number) {
  const z = s.ver - ver;
  const nog = eerst * (1 - glij(0, 0.1, s.t));
  const hoek = Math.min(nog, -0.95 * glij(0.02, 0.42, z)) + Math.max(0, nog);
  kantel(hoek);
  p[voet + VOET.x] = x - heup(voet);
  p[voet + VOET.y] = rol.y;
  p[voet + VOET.z] = z + rol.z;
  p[voet + VOET.kantel] = hoek;
  p[voet + VOET.draai] = 0.07;
  p[voet + VOET.teen] = Math.max(0, -hoek);
  p[rolVan(voet)] = 0;
}

/** Waar een voet stond toen de sprong begon. */
function zetEerst(s: Springer, p: Pose, voet: number) {
  const hoek = s.van[voet + VOET.kantel]!;
  kantel(hoek);
  const zweeft = s.van[voet + VOET.y]! - rol.y;
  zetStaand(s, p, voet, s.begin - s.van[voet + VOET.z]! + rol.z, s.van[voet]! + heup(voet), hoek);
  p[voet + VOET.y]! += zweeft;
}

/** Een voet in de lucht, langs vaste standen. */
function zetZwaai(s: Springer, p: Pose, voet: number, standen: Standen, los: number) {
  const w = glij(los, los + 0.07, s.t);
  if (w <= 0) return;
  // Wie eerder los moet, begint eerder en doet over dezelfde zwaai wat langer.
  const [eerst, samen] = [standen[0]![0]!, standen[2]![0]!];
  const t = s.t < samen ? eerst + ((s.t - los) / (samen - los)) * (samen - eerst) : s.t;
  const lees = (kolom: number) => leesStand(standen, kolom, t);
  naar(p, voet + VOET.z, s.ver - lees(1) / s.schaal, w);
  naar(p, voet + VOET.x, lees(2) - heup(voet), w);
  naar(p, voet + VOET.y, lees(3) + lees(4) * s.hoog, w);
  for (let k = VOET.kantel; k <= VOET.teen; k++) naar(p, voet + k, lees(k + 2), w);
  p[rolVan(voet)] = lees(8) * w;
}

function zetAanloop(s: Springer, p: Pose, voet: number, { van, tot, ver, opzij }: (typeof STAP)['links' | 'rechts'], stapt: boolean) {
  if (stapt && s.t >= tot) {
    zetStaand(s, p, voet, ver / s.schaal, opzij, 0);
    return;
  }
  zetEerst(s, p, voet);
  if (!stapt) return;
  // Staat de voet al ver achter, dan gaat hij meteen.
  const vroeg = van * (1 - glij(0.15, 0.35, s.van[voet + VOET.z]!));
  const deel = glij(vroeg, tot, s.t);
  // Eerst alleen omhoog, en vlak voor het neerkomen alleen nog omlaag.
  const naast = glij(vroeg + 0.02, tot - 0.03, s.t);
  naar(p, voet + VOET.z, s.ver - ver / s.schaal, naast);
  naar(p, voet + VOET.x, opzij - heup(voet), naast);
  naar(p, voet + VOET.y, ENKEL_Y, deel);
  naar(p, voet + VOET.kantel, 0, deel);
  naar(p, voet + VOET.teen, 0, deel);
  p[voet + VOET.y]! += Math.sin(Math.PI * deel) * 0.08;
}

function zetBenen(s: Springer, p: Pose) {
  if (s.t < LANDT.t) {
    zetAanloop(s, p, POSE.voetR, STAP.rechts, s.pas);
    if (s.t < s.los && p[POSE.voetR + VOET.z]! > ACHTER) s.los = s.t;
    zetZwaai(s, p, POSE.voetR, RECHTS, s.los);
    // Komt neer zoals de gewone pas verdergaat.
    const w = glij(LANDT.t - 0.08, LANDT.t, s.t);
    for (let k = 0; k < 6; k++) if (k !== VOET.z) naar(p, POSE.voetR + k, loopt[POSE.voetR + k]!, w);
  }
  const over = glij(0.8, 0.98, s.t);
  if (over >= 1) return;
  zetAanloop(s, p, POSE.voetL, STAP.links, true);
  zetZwaai(s, p, POSE.voetL, LINKS, LOS.links);
  for (let k = 0; k < 6; k++) naar(p, POSE.voetL + k, loopt[POSE.voetL + k]!, over);
  p[POSE.rolL]! *= 1 - over;
}

const ROMP = [POSE.bekkenX, POSE.bekkenZ, POSE.bekkenKantel, POSE.bekkenRol, POSE.rugBuig, POSE.rugRol, POSE.hoofdKnik, POSE.hoofdRol];
const ROMPKOLOM = [3, 4, 5, 6, 7, 8, 9, 10];

/** Hoe het hele lijf staat, na alle gebaren en voor de botten. `bezet` is hoe ver de rechterhand al iets vasthoudt. */
export function zetSprong(s: Springer, p: Pose, bezet: number) {
  if (s.t < 0) return;
  if (s.nieuw) begin(s, p);
  loopt.set(p);
  const lees = (kolom: number) => leesStand(LIJF, kolom, s.t);
  const w = glij(0, 0.18, s.t) * glij(1, 0.86, s.t);
  if (s.t < 0.5) mengPose(p, s.van, 1);
  naar(p, POSE.bekkenY, lees(1) + lees(2) * s.hoog, w);
  ROMP.forEach((plek, i) => naar(p, plek, lees(ROMPKOLOM[i]!), w));
  for (const plek of [POSE.bekkenDraai, POSE.rugDraai, POSE.hoofdDraai]) naar(p, plek, 0, w);
  zetBenen(s, p);
  const hoogte = glij(0.3, 0.5, s.t) * glij(0.85, 0.65, s.t);
  zetArm(p, POSE.armL, w, 0.5, 0.15, 0.2, 0.7, 0.4, 0.2, 0.3);
  zetArm(p, POSE.armR, w * (1 - bezet), -0.35 + 0.5 * hoogte, 0.25 + 0.75 * hoogte, 0.2, 0.9, 0.2, 0, 0.5);
}

/** Als de botten staan: de linkerhand op het deurtje. */
export function steunOpPoort(s: Springer, p: Pose) {
  if (s.t < 0) return;
  const w = glij(0.12, 0.34, s.t) * glij(0.78, 0.66, s.t);
  if (w <= 0) return;
  naar(p, POSE.armL + ARM.onderarm, HAND.onderarm, w);
  naar(p, POSE.armL + ARM.pols, HAND.pols, w);
  naar(p, POSE.armL + ARM.vingers, 0.15, w);
  // Van boven erop, en ook weer omhoog eraf.
  const erboven = 0.26 * glij(0.44, 0.34, s.t) + 0.14 * glij(0.62, 0.7, s.t);
  grijp(p, true, HAND.x - s.zij, s.hoog + HAND.op + erboven, s.ver, w, false, ELLEBOOG);
}
