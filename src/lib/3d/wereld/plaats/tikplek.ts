import type { Navigatie, Plaats } from '../typen';
import { plekkenInTrein, plekkenOpAndereVloer } from './ernaast';
import type { Ruimte } from './ruimte';

const STAP_M = 0.2;
const VERST_M = 90;
/** Een stoelleuning is dun: in de trein kijken we fijner, en tot vlak boven de vloer. */
const [STAP_TREIN_M, VLOER_DIK_M] = [0.08, 0.12];
/** Eerst een stukje vrij van de camera, anders raak je de muur waar hij tegenaan hangt. */
const BEGIN_M = 0.8;
/** De ruimte is grof: vlak boven een vloer telt die al als dicht. */
const BOVEN_VLOER_M = [0.2, 0.4, 0.6];

/** Zo dicht bij een ding telt de muur waar het aan hangt niet mee. */
const BIJ_DING_M = 0.7;

/** Muren zijn op een halve meter nauwkeurig: een dunne stijl lijkt een blok. Zoveel links en rechts van het ding kijken we er ook langs. */
const ERLANGS_M = [0, -0.35, 0.35];

/** Staat er geen muur of vloer tussen de camera en deze plek? */
export function isTeZien(oog: Plaats, plek: Plaats, { dicht }: Ruimte): boolean {
  const [dx, dy, dz] = [plek.x - oog.x, plek.y - oog.y, plek.z - oog.z];
  const [tot, plat] = [Math.hypot(dx, dy, dz), Math.hypot(dx, dz) || 1];
  return ERLANGS_M.some((opzij) => {
    const [naarX, naarZ] = [dx - (dz / plat) * opzij, dz + (dx / plat) * opzij];
    for (let ver = BEGIN_M; ver < tot - BIJ_DING_M; ver += STAP_M) {
      const deel = ver / tot;
      if (dicht(oog.x + naarX * deel, oog.y + dy * deel, oog.z + naarZ * deel)) return false;
    }
    return true;
  });
}

/** Ligt hier, op welke hoogte je ook tikt, een open deur waar je door naar buiten kijkt? */
const DEUR_M = [0, 0.4, 0.8, 1.2, 1.6, 2];
const isOpening = (navigatie: Navigatie, p: Plaats) =>
  DEUR_M.some((zak) => navigatie.vloerBij({ ...p, y: p.y - zak })?.soort === 'deur');
/** Schuiner omhoog dan dit wijs je naar het plafond, niet naar een plek. */
const OMHOOG = 0.3;

interface Raak {
  plek: Plaats;
  /** Raakte je de vloer zelf, of iets dat erop staat? */
  opVloer: boolean;
}

/** Binnen in de trein blijft een tik steken op een stoel, wand of ruit. Null: hij gaat door een open deur naar buiten. */
function raakInTrein(oog: Plaats, richting: Plaats, navigatie: Navigatie, { dicht }: Ruimte): Raak | null {
  const p = { ...oog };
  let vrij: Plaats | null = null;
  for (let ver = 0; ver < VERST_M; ver += STAP_TREIN_M) {
    if (!dicht(p.x, p.y, p.z)) vrij = { ...p };
    else if (vrij) return isOpening(navigatie, p) ? null : { plek: vrij, opVloer: false };
    const hoogte = navigatie.vloerBij(p)?.hoogte(p.x, p.z);
    if (vrij && hoogte !== undefined && p.y <= hoogte + VLOER_DIK_M && richting.y < 0) return { plek: { ...p, y: hoogte }, opVloer: true };
    p.x += richting.x * STAP_TREIN_M;
    p.y += richting.y * STAP_TREIN_M;
    p.z += richting.z * STAP_TREIN_M;
  }
  // Hangt er een bord vlak voor je ogen, dan telt waar je zelf bent.
  return { plek: vrij ?? oog, opVloer: false };
}

/** De eerste vloer die je raakt als je vanaf `oog` in deze richting kijkt, of null als er iets voor zit. */
function raakBuiten(oog: Plaats, richting: Plaats, navigatie: Navigatie, { dicht }: Ruimte): Raak | null {
  const p = { ...oog };
  const vlakBoven = () => BOVEN_VLOER_M.some((zak) => navigatie.vloerBij({ ...p, y: p.y - zak }));
  for (let ver = 0; ver < VERST_M; ver += STAP_M) {
    const vloer = navigatie.vloerBij(p);
    const hoogte = vloer?.hoogte(p.x, p.z);
    if (hoogte !== undefined && p.y <= hoogte && richting.y < 0) return { plek: { x: p.x, y: hoogte, z: p.z }, opVloer: true };
    if (!vloer && ver > BEGIN_M && dicht(p.x, p.y, p.z) && !vlakBoven()) return null;
    p.x += richting.x * STAP_M;
    p.y += richting.y * STAP_M;
    p.z += richting.z * STAP_M;
  }
  return null;
}

/** `trein`: de wanden en stoelen om je heen als je in een trein bent, anders null. */
type Tik = [oog: Plaats, richting: Plaats, navigatie: Navigatie, ruimte: Ruimte, trein?: Ruimte | null];

function raak(...[oog, richting, navigatie, ruimte, trein]: Tik): Raak | null {
  if (trein && richting.y > OMHOOG) return null;
  return (trein && raakInTrein(oog, richting, navigatie, trein)) ?? raakBuiten(oog, richting, navigatie, ruimte);
}

/** Wat je raakt als je vanaf `oog` in deze richting kijkt, of null als er iets voor zit. */
export const zoekTikplek = (...tik: Tik): Plaats | null => raak(...tik)?.plek ?? null;

/** Plekken waar je heen kunt lopen als je hier tikt, de beste eerst. Raak je een stoel of wand, dan de vloer ernaast. */
export function zoekLoopplekken(...tik: Tik): Plaats[] {
  const geraakt = raak(...tik);
  if (!geraakt) return [];
  const [, , navigatie, , trein] = tik;
  const ernaast = trein ? plekkenInTrein(navigatie, geraakt.plek, trein) : plekkenOpAndereVloer(navigatie, geraakt.plek);
  return geraakt.opVloer ? [geraakt.plek, ...ernaast] : ernaast;
}
