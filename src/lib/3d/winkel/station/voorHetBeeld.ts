import type { Plaats } from '../../wereld/typen';

/** Zo dicht langs de kijklijn sta je in de weg, en zo dicht bij de speler niet meer: dan zie je diegene ernaast. */
const [LANGS_M, BIJ_SPELER_M] = [0.42, 0.75];
/** Dichterbij kijk je door je eigen ogen; dan hoort iedereen er gewoon te zijn. */
const EIGEN_OGEN_M = 1;

/** Staat iemand tussen de camera en de speler? Die tekenen we even niet, anders kijk je tegen een rug aan. */
export function staatVoorHetBeeld(oog: Plaats, speler: Plaats, mens: Plaats): boolean {
  const [dx, dz] = [speler.x - oog.x, speler.z - oog.z];
  const ver = Math.hypot(dx, dz);
  if (ver < EIGEN_OGEN_M || Math.abs(mens.y - speler.y) > 1) return false;
  const [mx, mz] = [mens.x - oog.x, mens.z - oog.z];
  const langs = (mx * dx + mz * dz) / ver;
  const naast = Math.abs(mx * dz - mz * dx) / ver;
  return naast < LANGS_M && langs > -LANGS_M && langs < ver - BIJ_SPELER_M;
}
