import type { Punt } from '../../../../spoor/spoorpad';
import type { Plaats } from '../../../../wereld/typen';
import { HAL_Y, KOLOM_M, naarPlan, plafond, plek, RINGEN, rond } from './plan';

/** Wat er in de hal staat, naar de plattegrond en foto's; de losse tafels staan ongeveer goed. Alles in `u` en `v`. */
export const RONDE_TAFELS: readonly Punt[] = [
  [3, -19.5], [8, -22], [12.6, -24.5], [6, -16], [11, -18], [13.2, -12.5], [-11, -14.5], [-20, 14], [-23.5, 21],
  [-13.5, 4.55], [-21.3, 9.35],
];
export const TAFEL_R = 0.75;
/** Boekenkasten in rijen: van en tot `u`, op deze `v`. */
export const KASTEN = [22.5].flatMap((v) => [[-13.2, -7.3], [-6, 0], [1.2, 7.1], [8.3, 14.2]].map(([van,
  tot]) => ({ van: van!, tot: tot!, v })));
export const KAST = { half: 0.28, hoog: 2 } as const;
export const KANTINE = { u: -19.2, v: 4.2, half: [0.48, 2.45] as const };
/** De blauwe balie is een ronde band met een opening. */
export const BALIE = { u: -6.9, v: -0.5, straal: [2.5, 3.2], hoek: [32, 307], hoog: 1.1 } as const;
/** Vanaf de rode banken kijk je naar de kegel. Links de ontvangst, rechts de studietafels. */
const GROEPEN: readonly Punt[] = [
  [4.1, -3.8], [8.4, -3.35], [3.8, 0.3], [8, 0.8], [13.1, 0.35],
  [4.4, 4.5], [8.4, 4.95], [5.1, 9.1], [9.4, 9.95],
];
export const STUDIE = GROEPEN.map(([u, v]) => ({ u, v, half: [1.18, 0.62] as const }));
export const BANKEN = [-3.95, 3.95];
/** Dwars door een studieblok, van de kegel naar de kantoren. */
export const RUG_V = 16.1;
export const TUSSEN = 1.2;
export const RUGGEN = [RUG_V, RUG_V + 2 * TUSSEN];
export const BLADEN = [RUG_V - TUSSEN, RUG_V + TUSSEN, RUG_V + 3 * TUSSEN];
export const ZITRIJ = [-1.65, -0.55, 0.55, 1.65];
export const LANGE_TAFEL = { u: -12.6, v: 13.4, half: [2.1, 0.55], hoog: 0.75 } as const;
export const PLANTEN: readonly Punt[] = [[-10, 11.7], [-9.3, 13.2], [-16.8, 12.3], [-15.5, -9.7], [-19.8, 0.6], [13.8, 10.5], [-14.5, 26]];
/** De schuine poten onder de kegel: onderaan en bovenaan, in graden. */
export const POTEN = Array.from({ length: 12 }, (_, i) => {
  const [hoek, scheef] = [i * 30 + 12, i % 2 ? 9 : -9];
  return { onder: hoek + scheef, boven: hoek, r: 12.1 };
});

const N = [-4, -3, -2, -1, 0, 1, 2];
/** Ranke ronde kolommen, elke 7,2 meter, behalve onder de kegel. */
export const KOLOMMEN: readonly Punt[] = N.flatMap((i) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k): Punt => [i * KOLOM_M, k * KOLOM_M]))
  .filter(([u, v]) => Math.hypot(u, v) > 14 && u > westkant(v) && v > noordkant(u) && (v < 26 || u < -19) && plafond(plek(u,
    v)) > HAL_Y + 2.2);
function westkant(v: number) { return -14.6 - (17.2 * (v + 16.1)) / 52.5; }
function noordkant(u: number) { return -15.4 - ((u + 15.3) * 18.7) / 31.3; }

export interface Stoel extends Plaats {
  id: string;
  /** Kijkrichting in radialen: 0 is het noorden, rechtsom. */
  hoek: number;
  /** Hier sta je als je opstaat. */
  achter: Punt;
}
const richting = ([x, z]: Punt, [nx, nz]: Punt) => Math.atan2(nx - x, z - nz);

/** Drie stoelen om elke ronde tafel. */
const bijTafels = RONDE_TAFELS.flatMap(([u, v], nr) => [0, 1, 2].map((k): Stoel => {
  const op = (r: number) => plek(u + Math.sin(nr + k * 2.094) * r, v - Math.cos(nr + k * 2.094) * r);
  const [x, z] = op(1.05);
  // Bij de laatste tafel staat een kolom vlak achter de eerste stoel.
  return { id: `bieb-tafel-${nr}-${k}`, x, y: HAL_Y, z, hoek: richting([x, z], plek(u, v)), achter: op(nr === 8 && k === 0 ? 1.5 : 1.75) };
}));
const bijLangeTafel = [-1, 1].flatMap((kant) => [-1.3, 0, 1.3].map((opzij, k): Stoel => {
  const { u, v, half } = LANGE_TAFEL;
  const op = (r: number) => plek(u + opzij, v + kant * (half[1] + r));
  const [x, z] = op(0.35);
  return { id: `bieb-lang-${kant}-${k}`, x, y: HAL_Y, z, hoek: richting([x, z], plek(u + opzij, v)), achter: op(1.05) };
}));
/** Rond het gat in elke vloer staat een lange ronde tafel; je zit met je gezicht naar het midden. */
export const BLAD = { van: 0.12, tot: 0.85, hoog: 0.75 } as const;
const inKegel = RINGEN.flatMap(({ y, gat, stoelen }, ring) => Array.from({ length: stoelen }, (_, k): Stoel => {
  const graden = ((k + 0.5) * 360) / stoelen;
  const [x, z] = rond(graden, gat + 1.2);
  return { id: `bieb-ring-${ring}-${k}`, x, y, z, hoek: richting([x, z], plek(0, 0)), achter: rond(graden, gat + 1.95) };
}));
const studieplekken = STUDIE.flatMap(({ u, v }, nr) => [-1, 1].flatMap((kant) =>
  [-0.57, 0.57].map((du, i): Stoel => {
    const [x, z] = plek(u + du, v + kant * 0.98);
    return { id: `bieb-studie-${nr}-${kant}-${i}`, x, z, y: HAL_Y, hoek: richting([x, z], plek(u + du, v)),
      achter: plek(u + du, v + kant * 1.65) };
  })));
// Vanaf de bank stap je aan het uiteinde uit. De losse stoelen schuiven naar achteren.
const bankplekken = BANKEN.flatMap((u, nr) => RUGGEN.flatMap((rug, rij) =>
  [-1, 1].flatMap((kant) => ZITRIJ.map((du, i): Stoel => {
    const [x, z] = plek(u + du, rug + kant * 0.39);
    return { id: `bieb-bank-${nr}-${rij}-${kant}-${i}`, x, z, y: HAL_Y,
      hoek: richting([x, z], plek(u + du, rug + kant * TUSSEN)), achter: plek(u + Math.sign(du) * 2.77, rug + kant * 0.4) };
  }))));
const buitenrij = BANKEN.flatMap((u, nr) => RUGGEN.flatMap((rug, rij) => {
  const kant = rij === 0 ? -1 : 1;
  return ZITRIJ.map((du, i): Stoel => {
    const [x, z] = plek(u + du, rug + kant * 2.04);
    return { id: `bieb-werk-${nr}-${rij}-${i}`, x, z, y: HAL_Y,
      hoek: richting([x, z], plek(u + du, rug)), achter: plek(u + du, rug + kant * 2.76) };
  });
}));
export const STOELEN: readonly Stoel[] = [...bijTafels, ...bijLangeTafel, ...inKegel, ...studieplekken, ...bankplekken, ...buitenrij];
export const midden = ({ x, z }: Plaats): Punt => naarPlan([x, z]);
