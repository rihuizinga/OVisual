import type { Navigatie, Plaats } from '../typen';
import type { Ruimte } from './ruimte';

const STAP_M = 0.2;
const VERST_M = 90;
/** Eerst een stukje vrij van de camera, anders raak je de muur waar hij tegenaan hangt. */
const BEGIN_M = 0.8;
/** De ruimte is grof: vlak boven een vloer telt die al als dicht. */
const BOVEN_VLOER_M = [0.2, 0.4, 0.6];

/** Zo dicht bij een ding telt de muur waar het aan hangt niet mee. */
const BIJ_DING_M = 0.7;

/** Staat er geen muur of vloer tussen de camera en deze plek? */
export function isTeZien(oog: Plaats, plek: Plaats, { dicht }: Ruimte): boolean {
  const [dx, dy, dz] = [plek.x - oog.x, plek.y - oog.y, plek.z - oog.z];
  const tot = Math.hypot(dx, dy, dz);
  for (let ver = BEGIN_M; ver < tot - BIJ_DING_M; ver += STAP_M) {
    const deel = ver / tot;
    if (dicht(oog.x + dx * deel, oog.y + dy * deel, oog.z + dz * deel)) return false;
  }
  return true;
}

/** De eerste vloer die je raakt als je vanaf `oog` in deze richting kijkt, of null als er iets voor zit. */
export function zoekTikplek(oog: Plaats, richting: Plaats, navigatie: Navigatie, { dicht }: Ruimte): Plaats | null {
  const p = { ...oog };
  const vlakBoven = () => BOVEN_VLOER_M.some((zak) => navigatie.vloerBij({ ...p, y: p.y - zak }));
  for (let ver = 0; ver < VERST_M; ver += STAP_M) {
    const vloer = navigatie.vloerBij(p);
    const hoogte = vloer?.hoogte(p.x, p.z);
    if (hoogte !== undefined && p.y <= hoogte && richting.y < 0) return { x: p.x, y: hoogte, z: p.z };
    if (!vloer && ver > BEGIN_M && dicht(p.x, p.y, p.z) && !vlakBoven()) return null;
    p.x += richting.x * STAP_M;
    p.y += richting.y * STAP_M;
    p.z += richting.z * STAP_M;
  }
  return null;
}
