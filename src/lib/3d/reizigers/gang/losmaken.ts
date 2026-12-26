import { volgRoute, type Loper, type RustigeNavigatie, type Voortgang } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Loopwereld } from './lopen';

/** Zo lang niet vooruit, dan zoekt iemand de vrije kant; lukt het zo lang niet, dan de andere kant. */
const [HAAKT_SEC, ZELFDE_KANT_SEC] = [1, 3];
const [PROEF_M, VRIJ_M] = [0.3, 0.27];
/** Zo lang achter hetzelfde blijven haken, dan een nieuwe weg vragen. */
const NIEUWE_WEG_SEC = 6;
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
    if (navigatie.vloerBij(proef)?.soort === 'lift') continue;
    loper.plek = navigatie.stap(van, x * stapje, z * stapje);
    return;
  }
}

type Loophulp = Pick<Loopwereld, 'navigatie' | 'drukte' | 'liften' | 'poortjes'>;

/** Loopt verder op de route, en schuift langs wat in de weg staat. Lang blijven haken is vastzitten: vraag dan een nieuwe weg. */
export function loopRoute(loper: Loper, sec: number, { navigatie, drukte, liften, poortjes }: Loophulp): Voortgang {
  const van = loper.plek;
  const voortgang = volgRoute(navigatie, loper, sec, drukte, liften, poortjes.poorten);
  // In de rij voor een poortje sta je met reden stil.
  if (loper.poort) loper.hapert.sec = 0;
  const [doel, haakt] = [loper.route[loper.volgende], loper.hapert.sec];
  if (!doel || voortgang !== 'onderweg' || loper.lift || loper.poort) return voortgang;
  schuifLangs(loper, van, doel, haakt, loper.tempo * 0.6 * sec, navigatie);
  return haakt > NIEUWE_WEG_SEC ? 'vast' : voortgang;
}

/** Ieder checkt zelf in: zou iemand zo door een poortje gaan dat voor een ander openstaat? */
export function glipt({ poort }: Loper, van: Plaats, naar: Plaats, navigatie: RustigeNavigatie): boolean {
  return poort?.fase !== 'door' && Boolean(navigatie.vloerBij(naar)?.poort) && !navigatie.vloerBij(van)?.poort;
}

/** Een lift of een open poortje dat voor een ander is, stapt niemand per ongeluk in: dan gaat de deur achter hem dicht. */
export function blijfErbuiten(loper: Loper, van: Plaats, navigatie: RustigeNavigatie) {
  const [was, nu] = [navigatie.vloerBij(van), navigatie.vloerBij(loper.plek)];
  const inLift = !loper.lift && nu?.soort === 'lift' && was?.soort !== 'lift';
  // Ging het poortje in ditzelfde beeld dicht, dan is er opeens geen vloer meer waar iemand net op stapte.
  const inDicht = !loper.lift && loper.poort?.fase !== 'door' && was !== null && nu === null;
  if (inLift || inDicht || glipt(loper, van, loper.plek, navigatie)) loper.plek = van;
}
