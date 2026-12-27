import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import { loopRoute, schuifLangs } from './losmaken';
import { draai, tempoOp, volg, type Loopwereld } from './lopen';
import { wachtNaPoort, wegDoorPoort } from './poortjes';
import { vindTrapTerug } from './trapfout';
import type { Gezelschap, Reiziger } from '../typen';

/** Hoever de anderen naast en achter de eerste lopen; op een trap achter elkaar. */
const NAAST = [[0, 0], [0.62, 0.12], [0.1, 0.95], [0.7, 1.05]] as const;
const ACHTER_ELKAAR_M = 0.8;
const [KRUIMEL_M, KRUIMELS] = [0.15, 50];
/** Zo groot is de kring waarin ze staan te praten. */
const KRING_M = 0.52;
/** Pas gaan lopen als het de moeite is; zo schuifelt niemand. */
const [BEZET_SEC, OPGESCHOTEN_M, DICHTERBIJ_M] = [1, 0.25, 0.1];
const [BIJ_M, LOS_M, ACHTERAAN_M] = [0.12, 0.4, 1.3];

/** Zo ver achterop, of zo lang geen meter dichterbij: dan zoekt iemand zelf de weg. */
const [KWIJT_M, KWIJT_SEC, WEER_BIJ_M] = [2.2, 1.2, 1.5];

/** Wie bij elkaar hoort; wie alleen is, hoort bij zichzelf. */
export const groepVan = (r: Reiziger): readonly Reiziger[] => r.gezelschap?.leden ?? [r];

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Onthoudt waar de eerste net liep. */
function laatKruimel({ loper: { plek }, kruimels }: Reiziger) {
  const vorige = kruimels[0];
  if (vorige && ver(vorige, plek) < KRUIMEL_M && Math.abs(vorige.y - plek.y) < KRUIMEL_M) return;
  kruimels.unshift(plek);
  if (kruimels.length > KRUIMELS) kruimels.pop();
}

function kruimelOp({ kruimels, loper }: Reiziger, afstand: number): { plek: Plaats; voor: Plaats } {
  const welke = Math.min(kruimels.length - 1, Math.round(afstand / KRUIMEL_M));
  return { plek: kruimels[welke] ?? loper.plek, voor: kruimels[Math.max(0, welke - 2)] ?? loper.plek };
}

const staatStil = ({ fase }: Reiziger) => fase === 'is er';

/** Staat de eerste stil, dan komen de anderen er in een kring omheen staan; zit die, dan staan ze ervoor. */
function kringplek({ loper: { plek, hoek }, stap }: Reiziger, nummer: number, aantal: number, navigatie: RustigeNavigatie): Plaats {
  if (stap?.zitje) {
    const [vooruit, opzij] = [0.7, (nummer - aantal / 2) * 0.6];
    return navigatie.stap(plek, Math.sin(hoek) * vooruit + Math.cos(hoek) * opzij, Math.sin(hoek) * opzij - Math.cos(hoek) * vooruit);
  }
  const straal = KRING_M + aantal * 0.06;
  const rond = hoek + Math.PI + (nummer * 2 * Math.PI) / aantal;
  const [dx, dz] = [Math.sin(hoek) + Math.sin(rond), Math.cos(hoek) + Math.cos(rond)];
  return navigatie.stap(plek, dx * straal, -dz * straal);
}

function doelVan(eerste: Reiziger, lid: Reiziger, nummer: number, aantal: number, navigatie: RustigeNavigatie): Plaats {
  if (staatStil(eerste)) return kringplek(eerste, nummer, aantal, navigatie);
  const soort = navigatie.vloerBij(eerste.loper.plek)?.soort;
  const ruimte = !['trap', 'roltrap', 'deur'].includes(soort ?? '');
  const smal = !ruimte || ver(lid.loper.plek, eerste.loper.plek) > ACHTERAAN_M + nummer * 0.4;
  const [opzij, terug] = smal ? [0, ACHTER_ELKAAR_M * nummer] : NAAST[nummer]!;
  const { plek, voor } = kruimelOp(eerste, terug);
  if (opzij === 0) return plek;
  const lang = ver(plek, voor);
  const { hoek } = eerste.loper;
  const [rx, rz] = lang > 0.05 ? [-(voor.z - plek.z) / lang, (voor.x - plek.x) / lang] : [Math.cos(hoek), Math.sin(hoek)];
  return navigatie.stap(plek, rx * opzij, rz * opzij);
}

function loopMee(lid: Reiziger, doel: Plaats, sec: number, wereld: Loopwereld, eersteStaat: boolean) {
  const [{ loper }, { navigatie }] = [lid, wereld];
  const [mx, mz] = navigatie.vloerBij(loper.plek)?.stroom ?? [0, 0];
  const weg = ver(loper.plek, doel);
  // Meet wat iemand echt opschoot: wie steeds wordt teruggeduwd, loopt anders op de plaats of in een rondje.
  // Staat de eerste stil, dan telt alleen dichterbij komen: anders loopt iemand rondjes om een plekje waar hij niet bij kan.
  const verder = eersteStaat ? weg < lid.dichtst - DICHTERBIJ_M : ver(loper.plek, lid.vorige) > OPGESCHOTEN_M;
  if (!eersteStaat || lid.fase === 'is er') lid.dichtst = Infinity;
  else if (verder) lid.dichtst = weg;
  if (verder || lid.fase === 'is er') lid.vorige = loper.plek;
  if (lid.fase === 'loopt') loper.stil = verder ? 0 : loper.stil + sec;
  // Is het plekje al bezet, dan is hier ook goed.
  if (loper.stil > BEZET_SEC && weg < ACHTERAAN_M) lid.fase = 'is er';
  const gaat = lid.fase === 'loopt' ? weg > BIJ_M : weg > (loper.stil > BEZET_SEC ? ACHTERAAN_M : LOS_M);
  lid.fase = gaat ? 'loopt' : 'is er';
  const tempo = gaat ? Math.min(lid.tempo * 1.45, Math.max(0.35, weg * 2)) : 0;
  const mee = Math.min(1, sec * 7);
  const [wx, wz] = gaat ? [((doel.x - loper.plek.x) / weg) * tempo, ((doel.z - loper.plek.z) / weg) * tempo] : [0, 0];
  loper.vx += (wx - loper.vx) * mee;
  loper.vz += (wz - loper.vz) * mee;
  if (!gaat && Math.hypot(loper.vx, loper.vz) < 0.1) loper.vx = loper.vz = 0;
  const van = loper.plek;
  loper.plek = navigatie.stap(van, (loper.vx + mx) * sec, (loper.vz + mz) * sec, 0.2);
  if (gaat) schuifLangs(loper, van, doel, loper.stil, tempo * 0.6 * sec, wereld);
  else if (weg < LOS_M) loper.stil = 0;
  if (gaat) draai(lid, Math.atan2(loper.vx, -loper.vz), sec);
}

/** Dichtbij genoeg, en zonder hek, glas of trap ertussen? */
function isWeerBij({ loper: { plek } }: Reiziger, { loper: { plek: daar } }: Reiziger, navigatie: RustigeNavigatie): boolean {
  if (ver(plek, daar) > WEER_BIJ_M || Math.abs(plek.y - daar.y) > 1) return false;
  return ver(navigatie.stap(plek, daar.x - plek.x, daar.z - plek.z), daar) < 0.1;
}

/** Loopt een eigen route tot die weer bij de anderen is. Geeft waar zolang dat bezig is. */
function loopZelf(lid: Reiziger, eerste: Reiziger, sec: number, wereld: Loopwereld): boolean {
  const { loper } = lid;
  if (wachtNaPoort(loper, eerste.loper)) {
    [loper.vx, loper.vz, loper.stil] = [0, 0, 0];
    return true;
  }
  loper.tempo = tempoOp(lid, wereld.navigatie) * 1.25;
  lid.fase = 'loopt';
  const bijPoort = loper.poort || eerste.loper.poort || wereld.poortjes.tussen(loper.plek, eerste.loper.plek);
  const klaar = vindTrapTerug(lid, wereld.navigatie) === 'verdwaald' || (!bijPoort && isWeerBij(lid, eerste, wereld.navigatie))
    || loopRoute(loper, sec, wereld) !== 'onderweg';
  if (klaar) [lid.haaltIn, lid.kwijt] = [false, 0];
  return !klaar;
}

/** Wie de anderen kwijt is, loopt er langs een eigen route heen. Geeft waar zolang dat bezig is. */
function haalIn(lid: Reiziger, eerste: Reiziger, sec: number, wereld: Loopwereld): boolean {
  const { wegwijzer, poortjes } = wereld;
  if (lid.haaltIn) return loopZelf(lid, eerste, sec, wereld);
  const doorPoort = wegDoorPoort(lid.loper, eerste.loper);
  if (doorPoort) {
    volg(lid, doorPoort);
    return (lid.haaltIn = true);
  }
  const gescheiden = poortjes.tussen(lid.loper.plek, eerste.loper.plek);
  if (gescheiden) lid.loper.vx = lid.loper.vz = 0;
  const weg = ver(lid.loper.plek, eerste.loper.plek) + Math.abs(lid.loper.plek.y - eerste.loper.plek.y);
  const haakt = lid.fase === 'loopt' && lid.loper.stil > BEZET_SEC;
  const raaktAchter = weg > KWIJT_M && (lid.loper.stil > 0 || weg > KWIJT_M * 2);
  lid.kwijt = haakt || raaktAchter || (gescheiden && !eerste.loper.poort) ? lid.kwijt + sec : Math.min(0, lid.kwijt + sec);
  if (lid.kwijt < KWIJT_SEC) return gescheiden;
  // Even wachten met opnieuw vragen: het antwoord kan een paar tellen duren.
  lid.kwijt = -KWIJT_SEC;
  const { gezelschap } = lid;
  wegwijzer.vraag(lid.loper.plek, eerste.loper.plek, false, (route) => {
    if (!route || !lid.aanwezig || lid.gezelschap !== gezelschap) return;
    volg(lid, route);
    lid.haaltIn = true;
  });
  return gescheiden;
}

/** Iedereen behalve de eerste: meelopen, en bij het stilstaan naar elkaar toe draaien. */
export function volgEerste({ leden }: Gezelschap, sec: number, wereld: Loopwereld) {
  const eerste = leden[0]!;
  laatKruimel(eerste);
  leden.forEach((lid, nummer) => {
    if (nummer === 0 || lid.rit || haalIn(lid, eerste, sec, wereld)) return;
    loopMee(lid, doelVan(eerste, lid, nummer, leden.length, wereld.navigatie), sec, wereld, staatStil(eerste));
    if (lid.fase === 'loopt') return;
    const { plek } = eerste.loper;
    draai(lid, Math.atan2(plek.x - lid.loper.plek.x, lid.loper.plek.z - plek.z), sec);
  });
}

/** Staan ze met zijn allen bij elkaar? */
export const isSamen = ({ leden }: Gezelschap) => staatStil(leden[0]!) && leden.every(({ fase }) => fase === 'is er');
