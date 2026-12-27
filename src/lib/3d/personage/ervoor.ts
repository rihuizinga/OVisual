import type { Plaats } from '../wereld/typen';

/** Zo ver naast de lijn tussen de camera en jou is iemand bijna weg, en vanaf hier weer gewoon te zien. In meters, gemeten bij jou. */
const [WEG_M, HEEL_M] = [0.45, 0.95];
/** Wie zo dicht bij je staat, staat naast je. Jijzelf hoort daar ook bij. */
const NAAST_M = 0.5;
/** Ook wie vlak achter de camera staat steekt er nog doorheen. */
const ACHTER_M = 0.35;
/** Vlak voor de camera vult één hoofd het halve beeld, ook van wie ernaast zit. Zo dichtbij is iemand bijna weg, en vanaf hier niet. */
const [VLAK_M, RUIM_M] = [1, 1.6];
/** Staat iemand op een andere verdieping, dan zit er een vloer tussen. */
const VERDIEPING_M = 1.8;
/** Zoveel blijft er te zien, zodat je weet dat daar iemand staat. */
const REST = 0.15;

const lijn = { aan: false, x: 0, z: 0, y: 0, heenX: 0, heenZ: 0, ver: 1 };

/** Elk beeld aanroepen, met waar de camera en jij nu zijn. Null als niemand doorzichtig hoeft te worden. */
export function zetErvoor(oog: Plaats | null, ik: Plaats) {
  const ver = oog ? Math.hypot(ik.x - oog.x, ik.z - oog.z) : 0;
  lijn.aan = ver > NAAST_M;
  if (!oog || !lijn.aan) return;
  Object.assign(lijn, { x: oog.x, z: oog.z, y: ik.y, heenX: (ik.x - oog.x) / ver, heenZ: (ik.z - oog.z) / ver, ver });
}

/** Hoe zichtbaar iemand op deze plek is: 1 is gewoon, minder als die tussen de camera en jou staat. */
export function ervoor(x: number, y: number, z: number): number {
  if (!lijn.aan || Math.abs(y - lijn.y) > VERDIEPING_M) return 1;
  const [dx, dz] = [x - lijn.x, z - lijn.z];
  const langs = dx * lijn.heenX + dz * lijn.heenZ;
  if (langs < -ACHTER_M || langs > lijn.ver - NAAST_M) return 1;
  const dichtbij = (Math.hypot(dx, dz) - VLAK_M) / (RUIM_M - VLAK_M);
  // Dichter bij de camera vult iemand meer van het beeld, maar breder dan een lijf hoeft het gat ook daar niet te worden.
  const naast = Math.abs(dx * lijn.heenZ - dz * lijn.heenX) * Math.min(2, lijn.ver / Math.max(langs, 0.1));
  const deel = Math.min(1, Math.max(0, Math.min(dichtbij, (naast - WEG_M) / (HEEL_M - WEG_M))));
  return REST + (1 - REST) * deel;
}
