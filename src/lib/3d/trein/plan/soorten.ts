/** Wat we per treinsoort weten. Vloer en deurkruin zijn gemeten in de zijaanzichten van NS, de rest is naar het echte type. */
export interface Treinsoort {
  /** Meters aan elk eind waar alleen de machinist komt. */
  cabine: number;
  /** Vloer bij de deuren en bovenkant van de deur, in meters boven het spoor. */
  vloer: number;
  deurtop: number;
  /** Treinen met één breed deurblad in plaats van twee. */
  enkel: boolean;
  dubbeldek: boolean;
  /** Intercity: tafels bij het raam, deels busopstelling, en in de eerste klas 2 stoelen naast 1. */
  intercity: boolean;
}

const SOORTEN: [string, Treinsoort][] = [
  ['sng', { cabine: 3.84, vloer: 0.72, deurtop: 3.07, enkel: false, dubbeldek: false, intercity: false }],
  ['slt', { cabine: 4.2, vloer: 0.77, deurtop: 3.02, enkel: false, dubbeldek: false, intercity: false }],
  ['nsr_flirt', { cabine: 5.95, vloer: 0.8, deurtop: 3.12, enkel: false, dubbeldek: false, intercity: false }],
  ['icm', { cabine: 3.7, vloer: 0.96, deurtop: 3.1, enkel: false, dubbeldek: false, intercity: true }],
  ['icng', { cabine: 4.75, vloer: 0.8, deurtop: 3.02, enkel: true, dubbeldek: false, intercity: true }],
  ['virm', { cabine: 2.9, vloer: 1.05, deurtop: 3.2, enkel: false, dubbeldek: true, intercity: true }],
  ['ddz', { cabine: 3, vloer: 0.96, deurtop: 3.31, enkel: false, dubbeldek: true, intercity: true }],
];

/** Onbekend type: een gewone enkeldekker met deuren waar de tekening ze laat zien. */
const ANDERS: Treinsoort = { cabine: 4, vloer: 0.9, deurtop: 3.05, enkel: false, dubbeldek: false, intercity: false };

export function soortVan(beeld: string): Treinsoort {
  return SOORTEN.find(([naam]) => beeld.startsWith(naam))?.[1] ?? ANDERS;
}

export interface Bijzonderheden {
  /** Eerste klas in pixels van de tekening, waar NS een 1 en een streep tekent. Bij een dubbeldekker met het dek erbij. */
  eerste: [van: number, tot: number, dek?: 'onder' | 'boven'][];
  /**
   * Vakken zonder raam, of met een klein raampje, waar in dit type het toilet zit. De SLT kreeg zijn toilet pas later en de
   * tekening is ouder; daar is de plek geschat.
   */
  toilet: [van: number, tot: number][];
  /** Rolstoeltoegankelijk toilet. */
  ruim?: boolean;
  /**
   * Waar NS een rolstoel op de deur tekent, in meters vanaf de neus. Op de tekeningen van de ICM en de VIRM staat er geen; daar
   * weten we de plek niet.
   */
  rolstoel?: number[];
}

/**
 * Per tekening gemeten. Stiltezones laten we weg: de icoontjes in de tekeningen zijn te klein om er zeker van te zijn.
 */
const BIJZONDER: Record<string, Bijzonderheden> = {
  sng_3: { eerste: [[80, 190]], toilet: [[574, 640]], ruim: true, rolstoel: [33.2] },
  sng_4: { eerste: [[80, 190], [1390, 1500]], toilet: [[574, 640]], ruim: true, rolstoel: [33.2] },
  slt_4: { eerste: [[88, 198], [1248, 1358]], toilet: [[522, 570]], ruim: true, rolstoel: [24.4, 30.2] },
  slt_6: { eerste: [[88, 198], [1896, 2006]], toilet: [[522, 570]], ruim: true, rolstoel: [24.4, 30.2, 71, 76.9] },
  nsr_flirt_3: { eerste: [[124, 200], [1118, 1193]], toilet: [[604, 642]], ruim: true, rolstoel: [28] },
  nsr_flirt_4: { eerste: [[124, 200], [1482, 1558]], toilet: [[604, 642]], ruim: true, rolstoel: [28] },
  icm_3: { eerste: [[790, 1044]], toilet: [[1070, 1104]] },
  icm_4: { eerste: [[1173, 1600]], toilet: [[1070, 1104], [1626, 1658]] },
  icng_5: { eerste: [[988, 1484]], toilet: [[606, 672], [1522, 1576]], ruim: true, rolstoel: [28.3] },
  icng_8: { eerste: [[1006, 1324], [2118, 2437]], toilet: [[606, 672]], ruim: true, rolstoel: [28.3] },
  virm_4: { eerste: [[822, 1004, 'onder'], [1262, 1444]], toilet: [[1148, 1186], [1642, 1678]] },
  virm_6: { eerste: [[816, 998], [1940, 2122], [2380, 2562]], toilet: [[1078, 1112], [1696, 1736]] },
  ddz_4: {
    eerste: [[121, 279, 'boven'], [147, 211, 'onder'], [1356, 1549, 'onder'], [1444, 1549, 'boven']],
    toilet: [[517, 547], [1070, 1099]],
    rolstoel: [30.1],
  },
  ddz_6: {
    eerste: [
      [121, 279, 'boven'], [147, 211, 'onder'], [1356, 1549, 'onder'], [1444, 1549, 'boven'],
      [2460, 2653, 'onder'], [2548, 2653, 'boven'],
    ],
    toilet: [[517, 547], [1070, 1099]],
    rolstoel: [30.1, 83],
  },
};

export function bijzonderhedenVan(beeld: string): Bijzonderheden {
  return BIJZONDER[beeld] ?? { eerste: [], toilet: [] };
}
