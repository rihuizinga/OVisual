import type { Tegelvorm } from '../typen';

/**
 * De bron meet een voorgevel soms gekarteld: boven de winkel springt hij tot een meter terug, met scheve strookjes dak ertussen.
 * Op straat zie je dan stukken dak door de muur steken. Zulke gevels trekken we recht, tot in de nok.
 */

/** Zo ver mag de gevel hooguit terugspringen. Komt hij nergens vlak bij de voorgevel terug, dan is het een echte uitbouw. */
const [HOOGSTENS_M, RAAKT_M, KARTEL_M] = [1.3, 0.35, 0.5];
/** Een strookje ligt boven de deuren en ruim onder het dak, met nog een stuk muur erboven. */
const [VANAF_M, TOT_DEEL, MUUR_ERBOVEN_M] = [2.2, 0.7, 2];
const [MUUR_TOT, PLAT_VANAF, SPELING_M] = [0.3, 0.97, 0.1];

type Punt3 = readonly [x: number, y: number, z: number];

interface Voorgevel {
  x: number;
  z: number;
  /** Richting langs de gevel. */
  rx: number;
  rz: number;
  lengte: number;
}

const kolom = (x: number, z: number) => `${Math.round(x * 20)},${Math.round(z * 20)}`;

function helling([a, b, c]: readonly Punt3[]): number {
  const [ux, uy, uz] = [b![0] - a![0], b![1] - a![1], b![2] - a![2]];
  const [vx, vy, vz] = [c![0] - a![0], c![1] - a![1], c![2] - a![2]];
  const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
}

/** De muur waar deze driehoek met een zijde op straat staat. */
function voorgevel(hoeken: readonly Punt3[], grond: number): Voorgevel | null {
  const [a, b] = hoeken.filter(([, y]) => y < grond + 0.3);
  if (!a || !b) return null;
  const lengte = Math.hypot(b[0] - a[0], b[2] - a[2]);
  return lengte < 2 ? null : { x: a[0], z: a[2], rx: (b[0] - a[0]) / lengte, rz: (b[2] - a[2]) / lengte, lengte };
}

const diepte = ({ x, z, rx, rz }: Voorgevel, [px, , pz]: Punt3) => (px - x) * rz - (pz - z) * rx;

function langsGevel(gevel: Voorgevel, punt: Punt3): boolean {
  const langs = (punt[0] - gevel.x) * gevel.rx + (punt[2] - gevel.z) * gevel.rz;
  return langs > -SPELING_M && langs < gevel.lengte + SPELING_M && Math.abs(diepte(gevel, punt)) <= HOOGSTENS_M;
}

/** De hoeken achter deze gevel die erop horen te liggen, of niets als het geen kartel is. */
function kartels(gevel: Voorgevel, stroken: readonly (readonly Punt3[])[], hoogste: ReadonlyMap<string, number>): Set<string> {
  const raakt = (strook: readonly Punt3[]) => strook.some((p) => Math.abs(diepte(gevel, p)) < 0.05);
  const hier = stroken.filter((strook) => raakt(strook) && strook.every((p) => langsGevel(gevel, p)));
  const achter = hier.flat().filter((p) => Math.abs(diepte(gevel, p)) >= 0.05);
  const dieptes = achter.map((p) => Math.abs(diepte(gevel, p)));
  const muurErboven = achter.every((p) => hoogste.get(kolom(p[0], p[2]))! > p[1] + MUUR_ERBOVEN_M);
  if (!muurErboven || !(Math.min(...dieptes) < RAAKT_M && Math.max(...dieptes) > KARTEL_M)) return new Set();
  return new Set(achter.map(([x, , z]) => kolom(x, z)));
}

/** Legt gekartelde voorgevels van één gebouw in één vlak. Geeft terug of er iets veranderd is. */
export function trekRecht({ plek, index }: Pick<Tegelvorm, 'plek' | 'index'>, driehoeken: readonly number[]): boolean {
  const hoek = (i: number): Punt3 => [plek[i * 3]!, plek[i * 3 + 1]!, plek[i * 3 + 2]!];
  const vlakken = driehoeken.map((d) => [hoek(index[d]!), hoek(index[d + 1]!), hoek(index[d + 2]!)] as const);
  const hoogten = vlakken.flat().map(([, y]) => y);
  const [grond, top] = hoogten.reduce(([laag, hoog], y) => [Math.min(laag, y), Math.max(hoog, y)], [Infinity, -Infinity]);
  const stroken = vlakken.filter((vlak) => {
    if (vlak.some(([, y]) => y < grond + VANAF_M || y > grond + (top - grond) * TOT_DEEL)) return false;
    const schuin = helling(vlak);
    return schuin > MUUR_TOT && schuin < PLAT_VANAF;
  });
  if (stroken.length === 0) return false;
  const hoogste = new Map<string, number>();
  for (const [x, y, z] of vlakken.flat()) hoogste.set(kolom(x, z), Math.max(hoogste.get(kolom(x, z)) ?? y, y));
  const punten = new Set(driehoeken.flatMap((d) => [index[d]!, index[d + 1]!, index[d + 2]!]));
  let anders = false;
  for (const vlak of vlakken) {
    const gevel = helling(vlak) < 0.05 && voorgevel(vlak, grond);
    if (!gevel) continue;
    const recht = kartels(gevel, stroken, hoogste);
    if (recht.size === 0) continue;
    for (const i of punten) {
      const punt = hoek(i);
      if (!recht.has(kolom(punt[0], punt[2]))) continue;
      const diep = diepte(gevel, punt);
      plek[i * 3] = punt[0] - diep * gevel.rz;
      plek[i * 3 + 2] = punt[2] + diep * gevel.rx;
    }
    anders = true;
    break;
  }
  return anders;
}
