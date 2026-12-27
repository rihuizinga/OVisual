import * as THREE from 'three';
import * as K from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { schelp, staaf, strook } from '../vorm/sieraad';
import type { Punt2 } from '../vorm/typen';
import { blok, opPlek, plaat, plaatje } from '../vorm/vormen';
import { DISSEL, HEK_Z, KAST, OPENING, PLANK, VAK } from './maten';

/** Rubber om een velg, liggend getekend. */
const BAND: readonly Punt2[] = [[0.2, -0.08], [0.31, -0.08], [0.33, -0.05], [0.33, 0.05], [0.31, 0.08], [0.2, 0.08], [0.2, 0]];
const LIGGEND = new THREE.Matrix4().makeRotationX(Math.PI / 2);

/** Kast met een open voorkant; het geschilderde front staat ervoor. */
export function bouwKast(m: Metselaar) {
  const { half, onder, boven, achter, midden, voor } = KAST;
  blok(m, [-half, onder, achter], [half, boven, midden], K.ORGELROOM);
  // Bodem onder de pijpen, en de zijkanten en het plafond van de open ruimte.
  blok(m, [-half, onder, midden], [half, VAK.onder - 0.06, voor - 0.02], K.ORGELROOM);
  blok(m, [-OPENING.half - 0.05, onder, midden], [OPENING.half + 0.05, OPENING.van - 0.02, voor - 0.02], K.ORGELROOM);
  for (const kant of [-1, 1]) blok(m, [kant * half - 0.04, onder, midden], [kant * half + 0.04, boven, voor - 0.02], K.ORGELROOM);
  blok(m, [-half, boven, achter], [half, boven + 0.03, voor - 0.02], K.ORGELROOM);
  m.vlak([[-half, boven, midden], [half, boven, midden], [half, boven, voor], [-half, boven, voor]], K.ORGELNACHT);
  m.vlak([[-half, 1, midden + 0.01], [half, 1, midden + 0.01], [half, boven, midden + 0.01], [-half, boven, midden + 0.01]], K.ORGELNACHT);
  // Plank en het paneel daaronder.
  blok(m, [-PLANK.half + 0.05, onder, voor], [PLANK.half - 0.05, PLANK.onder, PLANK.voor - 0.08], K.ORGELROOM);
  blok(m, [-PLANK.half, PLANK.onder, voor], [PLANK.half, PLANK.boven, PLANK.voor], K.MARMER);
}

/** Waaier van metalen pijpen in het midden, het hoogst aan de zijkanten, en houten pijpen in de vakken. */
export function bouwPijpen(m: Metselaar) {
  for (let i = -8; i <= 8; i++) {
    const deel = Math.abs(i) / 8;
    const hoog = 0.42 + 0.42 * deel;
    m.in(opPlek(i * 0.135, OPENING.van, 0.36), () => {
      m.rond([[0.02, 0], [0.05, 0.12], [0.05, hoog], [0.062, hoog + 0.02], [0.045, hoog - 0.05]], 6, K.PIJP);
    });
  }
  for (const kant of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = kant * (VAK.van + 0.1 + i * 0.14);
    const hoog = 0.95 + 0.16 * Math.abs(i - 2);
    blok(m, [x - 0.052, VAK.onder - 0.06, 0.3], [x + 0.052, VAK.onder + hoog, 0.42], K.PIJPHOUT);
    blok(m, [x - 0.03, VAK.onder + 0.16, 0.42], [x + 0.03, VAK.onder + 0.24, 0.425], K.ORGELNACHT);
  }
  for (const kant of [-1, 1]) for (const x of [VAK.van + 0.02, VAK.tot - 0.02]) m.in(opPlek(kant * x, VAK.onder - 0.04, 0.5), () => {
    m.rond([[0.05, 0], [0.05, 0.05], [0.028, 0.08], [0.034, 0.5], [0.026, 1.1], [0.05, 1.14], [0.05, 1.2]], 8, K.WIT);
  });
  for (const kant of [-1, 1]) m.in(opPlek(kant * 2.95, 2.62, 0.5), () => schelp(m, 0.2, 0.12, K.ORGELSCHELP));
}

/** Band met een zilveren velg van vijf spaken, onder een rond spatbord. */
function wiel(m: Metselaar) {
  m.in(LIGGEND, () => m.rond(BAND, 14, K.SMEEDIJZER));
  m.in(LIGGEND, () => m.rond([[0.21, 0.02], [0.001, 0.02]], 18, K.ORGELNACHT));
  for (let i = 0; i < 5; i++) {
    const hoek = (i / 5) * 2 * Math.PI;
    staaf(m, [0, 0, 0.05], [Math.sin(hoek) * 0.19, Math.cos(hoek) * 0.19, 0.06], 0.035, 0.03, K.PIJP, 5);
  }
}

/** Onderstel van donkerrood staal, met aan elke kant één wiel en rechts een dissel met een groene motor. */
export function bouwWagen(m: Metselaar) {
  blok(m, [-2.9, 0.44, -0.62], [2.9, KAST.onder, 0.5], K.ORGELROOD);
  m.vlak([[-2.9, 0.44, -0.62], [2.9, 0.44, -0.62], [2.9, 0.44, 0.5], [-2.9, 0.44, 0.5]], K.ORGELROOD);
  const boog = Array.from({ length: 11 }, (_, i): Punt2 => {
    const hoek = Math.PI * (1 - i / 10);
    return [Math.cos(hoek) * 0.39, Math.sin(hoek) * 0.39];
  });
  for (const draai of [0, 180]) m.in(opPlek(0, 0, 0, draai), () => {
    m.in(opPlek(draai ? -0.95 : 0.95, 0.33, draai ? 0.72 : 0.6), () => {
      wiel(m);
      plaat(m, strook(boog, -0.05), -0.12, 0.13, K.ORGELROOD, true);
    });
  });
  for (const x of [-2.6, 2.6]) for (const z of [-0.5, 0.4]) staaf(m, [x, 0.02, z], [x, 0.46, z], 0.035, 0.035, K.SMEEDIJZER);
  staaf(m, [2.8, 0.52, 0], [DISSEL, 0.4, 0], 0.045, 0.04, K.ORGELROOD);
  staaf(m, [DISSEL - 0.1, 0.02, 0], [DISSEL - 0.1, 0.4, 0], 0.03, 0.03, K.SMEEDIJZER);
  blok(m, [3.15, 0.5, -0.17], [3.62, 0.78, 0.17], K.ORGELGROEN);
  m.in(opPlek(3.38, 0.78, 0), () => m.rond([[0.12, 0], [0.12, 0.09], [0.05, 0.13], [0.001, 0.13]], 10, K.SMEEDIJZER));
}

/** Dun hek ervoor. */
export function bouwHek(m: Metselaar) {
  for (const y of [0.35, 0.72]) staaf(m, [-3.2, y, HEK_Z], [3.2, y, HEK_Z], 0.014, 0.014, K.ORGELROOD, 5);
  for (let x = -3.2; x <= 3.21; x += 0.8) {
    blok(m, [x - 0.016, 0.02, HEK_Z - 0.016], [x + 0.016, 0.74, HEK_Z + 0.016], K.ORGELROOD, null);
    m.in(opPlek(x, 0.74, HEK_Z), () => m.rond([[0.001, 0], [0.035, 0.035], [0.001, 0.07]], 5, K.GOUD));
  }
}

/** Pijpen, onderstel en poppen van een afstand, als eenvoudige vlakken. */
export function bouwVeraf(m: Metselaar) {
  for (let i = -8; i <= 8; i++) plaatje(m, i * 0.135, 0.05, OPENING.van, OPENING.van + 0.44 + 0.053 * Math.abs(i), 0.41, K.PIJP);
  for (const kant of [-1, 1]) for (let i = 0; i < 5; i++) {
    plaatje(m, kant * (VAK.van + 0.1 + i * 0.14), 0.052, VAK.onder - 0.06, VAK.onder + 0.95 + 0.16 * Math.abs(i - 2), 0.42, K.PIJPHOUT);
  }
  blok(m, [-2.9, 0.44, -0.62], [2.9, KAST.onder, 0.5], K.ORGELROOD);
  for (const x of [-0.95, 0.95]) plaatje(m, x, 0.3, 0.02, 0.62, 0.62, K.SMEEDIJZER);
  for (const [x, jas] of [[-0.78, K.ROOD], [0, K.UNIFORM], [0.78, K.OKER]] as const) m.in(opPlek(x, PLANK.boven, PLANK.voor - 0.26), () => {
    m.rond([[0.08, 0], [0.1, 0.35], [0.1, 0.6], [0.04, 0.65]], 5, jas);
    m.rond([[0.03, 0.65], [0.05, 0.72], [0.01, 0.8]], 5, K.POPHUID);
  });
}
