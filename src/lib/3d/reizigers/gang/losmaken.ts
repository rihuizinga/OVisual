import { volgRoute, type Drukte, type Loper, type RustigeNavigatie, type Voortgang } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import { ver } from '../plek/meten';
import type { Loopwereld } from './lopen';

/** Zo lang niet vooruit, dan zoekt iemand de vrije kant; lukt het zo lang niet, dan de andere kant. */
const [HAAKT_SEC, ZELFDE_KANT_SEC] = [1, 3];
const [PROEF_M, VRIJ_M] = [0.3, 0.27];
/** Zo dichtbij komt niemand, ook niet in de drukte. */
export const LIJF_M = 0.4;
/** Zo lang achter hetzelfde blijven haken, dan een nieuwe weg vragen. */
const NIEUWE_WEG_SEC = 6;
/** Eerst bijna rechtuit, dan steeds verder opzij, steeds aan dezelfde kant: anders schuift iemand heen en weer. */
const KANTEN = [0.4, 0.8, 1.2, 1.6, 2.1, 2.6];

/** Zou je hier tegen iemand aan stappen? Verder weg gaan van wie al te dichtbij staat, mag altijd. */
function stapTegenIemand(loper: Loper, van: Plaats, naar: Plaats, drukte: Drukte): boolean {
  let raak = false;
  drukte.rond(naar, LIJF_M, (ander) => {
    if (ander !== loper && ver(ander.plek, naar) < ver(ander.plek, van)) raak = true;
  });
  return raak;
}

/**
 * Blijft iemand ergens achter haken, dan schuift die erlangs: langs muren, en ook langs wie daar staat of zit. `haakt` is hoelang al,
 * `van` waar iemand net stond.
 */
export function schuifLangs(
  loper: Loper, van: Plaats, doel: Plaats, haakt: number, stapje: number, { navigatie, drukte }: Pick<Loopwereld, 'navigatie' | 'drukte'>,
) {
  if (haakt < HAAKT_SEC || loper.lift || navigatie.vloerBij(van)?.stroom) return;
  const recht = Math.atan2(doel.z - van.z, doel.x - van.x);
  const zijde = Math.floor(haakt / ZELFDE_KANT_SEC) % 2 ? -1 : 1;
  for (const kant of KANTEN) {
    const [x, z] = [Math.cos(recht + kant * zijde), Math.sin(recht + kant * zijde)];
    const proef = navigatie.stap(van, x * PROEF_M, z * PROEF_M);
    if (Math.hypot(proef.x - van.x, proef.z - van.z) < VRIJ_M || Math.abs(proef.y - van.y) > 0.05) continue;
    if (navigatie.vloerBij(proef)?.soort === 'lift' || stapTegenIemand(loper, van, proef, drukte)) continue;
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
  schuifLangs(loper, van, doel, haakt, loper.tempo * 0.6 * sec, { navigatie, drukte });
  return haakt > NIEUWE_WEG_SEC ? 'vast' : voortgang;
}

/** Ieder checkt zelf in: zou iemand zo door een poortje gaan dat voor een ander openstaat? */
function glipt({ poort }: Loper, van: Plaats, naar: Plaats, navigatie: RustigeNavigatie): boolean {
  return poort?.fase !== 'door' && Boolean(navigatie.vloerBij(naar)?.poort) && !navigatie.vloerBij(van)?.poort;
}

/** Komt iemand zo per ongeluk ergens waar een deur achter hem dichtgaat: in een lift, of een poortje dat voor een ander openstaat? */
export function dwaaltAf(loper: Loper, van: Plaats, naar: Plaats, navigatie: RustigeNavigatie): boolean {
  const inLift = !loper.lift && navigatie.vloerBij(naar)?.soort === 'lift' && navigatie.vloerBij(van)?.soort !== 'lift';
  // Gaat een poortje in ditzelfde beeld achter een ander dicht, dan is de vloer daar ineens weg.
  const vloerWeg = !loper.lift && !navigatie.vloerBij(naar) && navigatie.vloerBij(van) !== null;
  return inLift || vloerWeg || glipt(loper, van, naar, navigatie);
}

/** Gaat er niet in, maar loopt erlangs: wie blijft staan, staat voor de opening in de weg. */
export function blijfErbuiten(loper: Loper, van: Plaats, navigatie: RustigeNavigatie) {
  const { plek } = loper;
  if (!dwaaltAf(loper, van, plek, navigatie)) return;
  loper.plek = van;
  const [recht, lang] = [Math.atan2(plek.z - van.z, plek.x - van.x), Math.hypot(plek.x - van.x, plek.z - van.z)];
  for (const kant of KANTEN.flatMap((hoek) => [hoek, -hoek])) {
    const kans = navigatie.stap(van, Math.cos(recht + kant) * lang, Math.sin(recht + kant) * lang);
    if (Math.hypot(kans.x - van.x, kans.z - van.z) < lang * 0.7 || dwaaltAf(loper, van, kans, navigatie)) continue;
    loper.plek = kans;
    return;
  }
}
