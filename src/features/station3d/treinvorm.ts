/** Schaal van de zijaanzichten van NS, gelijk voor alle treinen. */
export const PIXELS_PER_METER = 20.85;

export interface Treinvorm {
  breedte: number;
  hoogte: number;
  /** Per kolom de bovenrand en onderrand van de bak, in pixels vanaf boven. */
  boven: number[];
  onder: number[];
  /** Overal gelijke onderkant van de bak; daaronder zitten de wielen. */
  vloer: number;
  symmetrisch: boolean;
}

interface Pixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

const DEKKEND = 128;

function mediaan(waarden: number[]): number {
  return [...waarden].sort((a, b) => a - b)[Math.floor(waarden.length / 2)]!;
}

/** Vlakt dunne uitsteeksels weg, zoals de stroomafnemer en antennes. */
function vlakAf(waarden: number[], venster: number): number[] {
  return waarden.map((_, i) => mediaan(waarden.slice(Math.max(0, i - venster), i + venster + 1)));
}

/** Leest de omtrek van de trein uit het zijaanzicht. */
export function leesTreinvorm({ width, height, data }: Pixels): Treinvorm {
  const dekkend = (x: number, y: number) => data[(y * width + x) * 4 + 3]! > DEKKEND;
  const start = Math.round(height * 0.62);
  const boven: number[] = [];
  const onder: number[] = [];
  for (let x = 0; x < width; x++) {
    let y = start;
    while (y < height && !dekkend(x, y)) y++;
    if (y === height) {
      y = start;
      while (y > 0 && !dekkend(x, y)) y--;
    }
    let [top, bodem] = [y, y];
    while (top > 0 && dekkend(x, top - 1)) top--;
    while (bodem < height - 1 && dekkend(x, bodem + 1)) bodem++;
    boven.push(top);
    onder.push(bodem);
  }
  const vloer = Math.min(height - 1 - Math.round(0.55 * PIXELS_PER_METER), mediaan(onder));
  const glad = vlakAf(boven, 9);
  // Bij de neus telt elke pixel, dus daar niet afvlakken.
  const neus = Math.round(2.5 * PIXELS_PER_METER);
  const omtrek = glad.map((y, x) => (x < neus || x >= width - neus ? boven[x]! : y));
  const verschil = omtrek.reduce((som, y, x) => som + Math.abs(y - omtrek[width - 1 - x]!), 0) / width;
  return { breedte: width, hoogte: height, boven: omtrek, onder: onder.map((y) => Math.min(y, vloer)), vloer, symmetrisch: verschil < 3 };
}

/** Grenzen tussen de bakken als deel van de lengte, gemeten in de zijaanzichten. */
const GRENZEN: Record<string, number[]> = {
  ddz_4: [0.265, 0.526, 0.788],
  ddz_6: [0.174, 0.345, 0.518, 0.689, 0.861],
  icm_3: [0.333, 0.667],
  icm_4: [0.249, 0.5, 0.75],
  icng_5: [0.216, 0.384, 0.584, 0.784],
  icng_8: [0.143, 0.255, 0.367, 0.5, 0.632, 0.745, 0.856],
  nsr_flirt_3: [0.361, 0.638],
  nsr_flirt_4: [0.283, 0.5, 0.716],
  slt_4: [0.275, 0.5, 0.724],
  slt_6: [0.19, 0.345, 0.5, 0.654, 0.809],
  sng_3: [0.364, 0.636],
  sng_4: [0.286, 0.5, 0.715],
  virm_4: [0.252, 0.503, 0.748],
  virm_6: [0.169, 0.332, 0.499, 0.667, 0.831],
};

export function bakgrenzen(beeld: string, rijtuigen: number): number[] {
  return GRENZEN[beeld] ?? Array.from({ length: rijtuigen - 1 }, (_, i) => (i + 1) / rijtuigen);
}

export interface Front {
  /** Onderkant en bovenkant van de voorruit in meters boven het spoor. */
  ruit: [number, number];
  ruitBreedte: number;
  lampen: number;
}

const FRONTEN: [string, Front][] = [
  ['icng', { ruit: [2.35, 3.75], ruitBreedte: 0.74, lampen: 1.75 }],
  ['icm', { ruit: [3.75, 4.2], ruitBreedte: 0.62, lampen: 1.35 }],
  ['virm', { ruit: [2.5, 3.7], ruitBreedte: 0.8, lampen: 1.5 }],
  ['ddz', { ruit: [2.4, 3.5], ruitBreedte: 0.8, lampen: 1.45 }],
];

export function frontVan(beeld: string): Front {
  return FRONTEN.find(([naam]) => beeld.startsWith(naam))?.[1] ?? { ruit: [1.95, 3.35], ruitBreedte: 0.78, lampen: 1.4 };
}
