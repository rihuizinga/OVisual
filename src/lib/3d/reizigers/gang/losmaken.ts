import { volgRoute, type Drukte, type Lift, type Loper, type Poorten, type RustigeNavigatie, type Voortgang } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';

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

/** Waar iedereen overheen loopt en rekening mee houdt. */
interface Baan {
  navigatie: RustigeNavigatie;
  drukte: Drukte;
  liften: readonly Lift[];
  poorten?: Poorten | undefined;
}

/**
 * Loopt verder op de route, en schuift langs wat in de weg staat; bij een poortje wacht je gewoon je beurt af.
 * Lang blijven haken is vastzitten: vraag dan een nieuwe weg.
 */
export function loopRoute(
  { navigatie, drukte, liften, poorten }: Baan, loper: Loper, sec: number, voor: Drukte = drukte,
): Voortgang {
  const van = loper.plek;
  const voortgang = volgRoute(navigatie, loper, sec, voor, liften, poorten);
  const [doel, haakt] = [loper.route[loper.volgende], loper.hapert.sec];
  if (!doel || voortgang !== 'onderweg' || loper.lift || loper.poort) return voortgang;
  schuifLangs(loper, van, doel, haakt, loper.tempo * 0.6 * sec, navigatie);
  return haakt > NIEUWE_WEG_SEC ? 'vast' : voortgang;
}

/** Wie niet met de lift gaat, stapt er ook niet per ongeluk in: dan gaat de deur achter hem dicht. */
export function blijfUitLift(loper: Loper, van: Plaats, navigatie: RustigeNavigatie) {
  if (loper.lift || navigatie.vloerBij(loper.plek)?.soort !== 'lift' || navigatie.vloerBij(van)?.soort === 'lift') return;
  loper.plek = van;
}

/** Ieder checkt zelf in: wie meeloopt of opzij wordt geduwd, glipt niet door een poortje dat voor een ander openstaat. */
export function blijfUitPoort(loper: Loper, van: Plaats, navigatie: RustigeNavigatie) {
  if (loper.poort?.fase === 'door' || !navigatie.vloerBij(loper.plek)?.poort || navigatie.vloerBij(van)?.poort) return;
  loper.plek = van;
}
