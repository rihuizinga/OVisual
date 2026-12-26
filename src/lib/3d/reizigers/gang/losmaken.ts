import type { Loper, RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';

/** Zo lang niet vooruit, dan zoekt iemand de vrije kant; lukt het zo lang niet, dan de andere kant. */
const [HAAKT_SEC, ZELFDE_KANT_SEC] = [1, 3];
const [PROEF_M, VRIJ_M] = [0.3, 0.27];
/** Eerst bijna rechtuit, dan steeds verder opzij, steeds aan dezelfde kant: anders schuift iemand heen en weer. */
const KANTEN = [0.4, 0.8, 1.2, 1.6, 2.1, 2.6];

/** Blijft iemand ergens achter haken, dan schuift die erlangs. `haakt` is hoelang al, `van` waar iemand net stond. */
export function schuifLangs(loper: Loper, van: Plaats, doel: Plaats, haakt: number, stapje: number, navigatie: RustigeNavigatie) {
  if (haakt < HAAKT_SEC || loper.lift || navigatie.vloerBij(van)?.stroom) return;
  const recht = Math.atan2(doel.z - van.z, doel.x - van.x);
  const zijde = Math.floor(haakt / ZELFDE_KANT_SEC) % 2 ? -1 : 1;
  for (const kant of KANTEN) {
    const [x, z] = [Math.cos(recht + kant * zijde), Math.sin(recht + kant * zijde)];
    const proef = navigatie.stap(van, x * PROEF_M, z * PROEF_M);
    if (Math.hypot(proef.x - van.x, proef.z - van.z) < VRIJ_M || Math.abs(proef.y - van.y) > 0.05) continue;
    loper.plek = navigatie.stap(van, x * stapje, z * stapje);
    return;
  }
}

/** Wie niet met de lift gaat, stapt er ook niet per ongeluk in: dan gaat de deur achter hem dicht. */
export function blijfUitLift(loper: Loper, van: Plaats, navigatie: RustigeNavigatie) {
  if (loper.lift || navigatie.vloerBij(loper.plek)?.soort !== 'lift' || navigatie.vloerBij(van)?.soort === 'lift') return;
  loper.plek = van;
}
