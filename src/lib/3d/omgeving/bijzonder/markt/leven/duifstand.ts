import { klem, meng, vloeiend } from '@/lib/rekenen/getal';

type Punt = readonly [x: number, z: number];

/** Plekken waar een groepje duiven graag zit, in meters vanaf het midden van de Markt (x oost, z zuid). Verzonnen. */
export const PLEKKEN: readonly Punt[] = [[3, -7], [-22, 7], [17, -21], [-36, 11], [28, -8], [-6, 13]];
export const PER_GROEP = 8;
export const GROEPEN = 3;

/**
 * Waar de groepjes nu zitten. Er is maar één Markt, dus beeld en geluid delen dit: wie de duiven laat vliegen, laat ze ook klinken.
 * `opgevlogen` telt per groepje hoe vaak het opvloog.
 */
export const ZWERM = { wakker: false, plek: Array.from({ length: GROEPEN }, (_, i) => i), opgevlogen: Array<number>(GROEPEN).fill(0) };
/** Zo dichtbij vliegen ze op. */
export const SCHRIK_M = 3.4;
const VLUCHT_SEC = 3.2;
/** Zo lang duurt één keer een stukje lopen en daarna pikken. */
const BEURT_SEC = 3.6;
const LOOP_SEC = 1.3;
const ROND_M = 1.9;

export interface Duifstand {
  x: number;
  y: number;
  z: number;
  /** Kijkrichting in radialen om de staande as; 0 kijkt naar het zuiden. */
  draai: number;
  /** Voorover in radialen: pikken. */
  knik: number;
  /** Hoe ver de vleugels uit staan, 0 is dicht. */
  vleugel: number;
}

const ruis = (a: number, b: number) => {
  const getal = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return getal - Math.floor(getal);
};

/** Waar deze duif in deze beurt naartoe loopt, rond het midden van zijn groep. */
function pikplek(duif: number, beurt: number): Punt {
  const [hoek, ver] = [ruis(duif, beurt) * 2 * Math.PI, ROND_M * Math.sqrt(ruis(beurt, duif + 9))];
  return [Math.cos(hoek) * ver, Math.sin(hoek) * ver];
}

/** Scharrelen op de grond: een paar pasjes, en dan pikken. */
export function scharrel(duif: number, tijd: number): Duifstand {
  const eigen = tijd / BEURT_SEC + ruis(duif, 1);
  const beurt = Math.floor(eigen);
  const sec = (eigen - beurt) * BEURT_SEC;
  const [[ax, az], [bx, bz]] = [pikplek(duif, beurt), pikplek(duif, beurt + 1)];
  const deel = vloeiend(klem(sec / LOOP_SEC));
  const pikt = sec > LOOP_SEC && ruis(duif + 3, beurt) < 0.75;
  return {
    x: meng(ax, bx, deel), z: meng(az, bz, deel), y: 0, draai: Math.atan2(bx - ax, bz - az), vleugel: 0,
    knik: pikt ? 0.75 * Math.max(0, Math.sin((sec - LOOP_SEC) * 7)) : 0,
  };
}

/** Van de ene plek naar de andere vliegen; `null` als deze duif al geland is. */
export function vlieg(duif: number, [ax, az]: Punt, [bx, bz]: Punt, sinds: number): Duifstand | null {
  const deel = (sinds - ruis(duif, 5) * 0.45) / VLUCHT_SEC;
  if (deel >= 1) return null;
  const t = vloeiend(klem(deel));
  const [px, pz] = pikplek(duif, 0);
  return {
    x: meng(ax, bx, t) + px, z: meng(az, bz, t) + pz, y: (3.2 + ruis(duif, 6) * 1.6) * Math.sin(Math.PI * t),
    draai: Math.atan2(bx - ax, bz - az), knik: -0.25 * Math.cos(Math.PI * t),
    vleugel: deel <= 0 ? 0 : 0.45 + 0.55 * Math.sin(sinds * 34 + duif * 2),
  };
}

/** De vrije plek die het verst van de wandelaar ligt. */
export function kiesPlek(bezet: readonly number[], [x, z]: Punt): number {
  const ver = (i: number) => (bezet.includes(i) ? -1 : Math.hypot(PLEKKEN[i]![0] - x, PLEKKEN[i]![1] - z));
  return PLEKKEN.reduce((beste, _, i) => (ver(i) > ver(beste) ? i : beste), 0);
}
