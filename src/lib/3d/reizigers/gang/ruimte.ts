import type { Drukte, Loper, Omstander, RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';
import { dwaaltAf, LIJF_M } from './losmaken';

/** Voor de speler gaan mensen ruimer opzij dan voor elkaar. */
export const SPELER_M = 0.58;
/** Wie voorop loopt gaat pas opzij voor zijn eigen groep als die klem staat. Staat die stil, dan houdt iedereen gewoon afstand. */
const KLEM_M = 0.28;
const RICHTINGEN = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1];

/** Schuift weg van `ander`, en langs een muur of een dicht poortje opzij als het recht naar achteren niet kan. */
function wijk(loper: Loper, ander: Plaats, genoeg: number, deel: number, navigatie: RustigeNavigatie): Plaats {
  const { plek } = loper;
  const [dx, dz] = [plek.x - ander.x, plek.z - ander.z];
  const ver = Math.hypot(dx, dz);
  const hoek = ver > 0.01 ? Math.atan2(dz, dx) : plek.x * 7;
  let beste = plek;
  let meest = ver;
  for (const draai of RICHTINGEN) {
    const lang = (genoeg - ver) * deel * (1 + Math.abs(draai) * 0.8) + 0.01;
    const kans = navigatie.stap(plek, Math.cos(hoek + draai) * lang, Math.sin(hoek + draai) * lang, 0.12);
    const nu = Math.hypot(kans.x - ander.x, kans.z - ander.z);
    if (dwaaltAf(loper, plek, kans, navigatie)) continue;
    if (nu > meest + 0.001) [beste, meest] = [kans, nu];
    if (nu >= ver + (genoeg - ver) * deel) break;
  }
  return beste;
}

/** Laatste controle na het lopen: niemand staat in een ander of in de speler. Wie zit, blijft zitten. */
export function houdAfstand(r: Reiziger, drukte: Drukte, speler: Omstander, navigatie: RustigeNavigatie) {
  if (r.zit > 0 || (r.loper.lift && r.loper.lift.fase !== 'heen')) return;
  const leden = r.gezelschap?.leden ?? [];
  const voorop = leden[0] === r && r.fase === 'loopt';
  drukte.rond(r.loper.plek, LIJF_M, (ander) => {
    if (ander === r.loper || ander === speler) return;
    const genoeg = voorop && leden.some(({ loper }) => loper === ander) ? KLEM_M : LIJF_M;
    if (Math.hypot(ander.plek.x - r.loper.plek.x, ander.plek.z - r.loper.plek.z) >= genoeg) return;
    r.loper.plek = wijk(r.loper, ander.plek, genoeg, ander === leden[0]?.loper ? 1 : 0.6, navigatie);
  });
  // Als laatste de speler: daar gaat iedereen helemaal voor opzij.
  const { plek } = r.loper;
  const samen = Math.abs(speler.plek.y - plek.y) < 1.5 && Math.hypot(speler.plek.x - plek.x, speler.plek.z - plek.z) < SPELER_M;
  if (samen) r.loper.plek = wijk(r.loper, speler.plek, SPELER_M, 1, navigatie);
}
