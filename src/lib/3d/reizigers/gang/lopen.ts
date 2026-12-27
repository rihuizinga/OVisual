import { klem, kortsteDraai, vloeiend, meng } from '@/lib/rekenen/getal';
import type { Toeval } from '@/lib/rekenen/toeval';
import { beginRoute, type Drukte, type Lift, type Omstander, type RustigeNavigatie } from '../../navigatie';
import { DUUR } from '../../personage/beweging/overgang';
import type { Plaats } from '../../wereld/typen';
import { kiesGebaar } from './gebaren';
import { loopRoute } from './losmaken';
import type { Poortjes } from './poortjes';
import type { Plekken } from '../plek/plekken';
import type { Gezelschap, Reiziger, Stap } from '../typen';
import { vindTrapTerug, wegVanTrap } from './trapfout';
import type { Wegwijzer } from '../plek/wegwijzer';

export interface Loopwereld {
  navigatie: RustigeNavigatie;
  drukte: Drukte;
  liften: readonly Lift[];
  poortjes: Poortjes;
  wegwijzer: Wegwijzer;
  plekken: Plekken;
  toeval: Toeval;
}

/** Op een trap gaat het rustiger, en wie stilstaat op een roltrap laat zich dragen. */
const TEMPO = { trap: 0.72, roltrap: 0.6, stil: 0.02 };
const BIJ_EIND_M = 0.25;
const [DRAAI_PER_SEC, GEDRAAID] = [3.4, 0.12];
/** Zo ver opzijgeduwd loopt iemand weer terug, als er plaats is. */
const WEGGEDUWD_M = 0.45;
const RUIMTE_BIJ_BANK_M = 1;
/** Ieder loopt net iets anders dan de kortste lijn. */
const [EIGEN_LIJN_M, KORT_M] = [0.45, 25];
const ACHTER_M = 3.2;
const MEESTE_MISLUKT = 3;
/** Een omweg zoeken we zelf, verdeeld over beelden; `volgRoute` zou dat in één keer doen. */
const GEEN_EIGEN_OMWEG = 99;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Kun je hier recht op af lopen, zonder langs of over een trap te komen? Een lange lijn laten we liever zoals hij is. */
export function kanErlangs(plek: Plaats, naar: Plaats, navigatie: RustigeNavigatie): boolean {
  if (ver(plek, naar) > KORT_M) return false;
  const eind = navigatie.stap(plek, naar.x - plek.x, naar.z - plek.z);
  return ver(eind, naar) < 0.05 && Math.abs(eind.y - naar.y) < 0.05;
}

/** Schuift de bochten van een route een beetje op, alleen als je daar in een rechte lijn kunt komen. */
export function eigenLijn(route: readonly Plaats[], { navigatie, toeval }: Loopwereld): Plaats[] {
  const [ox, oz] = [(toeval() - 0.5) * 2 * EIGEN_LIJN_M, (toeval() - 0.5) * 2 * EIGEN_LIJN_M];
  const uit = [...route];
  const vlak = (punt: Plaats) => ['hal', 'gang', 'perron', 'straat'].includes(navigatie.vloerBij(punt)?.soort ?? '');
  for (let i = 1; i < uit.length - 1; i++) {
    const [voor, punt, na] = [uit[i - 1]!, uit[i]!, uit[i + 1]!];
    if (Math.abs(voor.y - punt.y) > 0.3 || Math.abs(na.y - punt.y) > 0.3 || !vlak(punt)) continue;
    const kans = navigatie.stap(punt, ox, oz);
    if (kanErlangs(kans, voor, navigatie) && kanErlangs(kans, na, navigatie)) uit[i] = kans;
  }
  return uit;
}

function vraagWeg(r: Reiziger, stap: Stap, wereld: Loopwereld) {
  r.fase = 'zoekt weg';
  const van = r.loper.plek;
  wereld.wegwijzer.vraag(van, stap.doel, r.metLift, (route) => {
    if (r.stap !== stap || !r.aanwezig || r.fase !== 'zoekt weg') return;
    if (!route) {
      r.mislukt++;
      r.stap = r.mislukt < MEESTE_MISLUKT ? stap : null;
      if (r.stap) vraagWeg(r, stap, wereld);
      return;
    }
    volg(r, eigenLijn(route, wereld));
  });
}

export function volg(r: Reiziger, route: readonly Plaats[]) {
  const { plek, hoek } = r.loper;
  // Dezelfde loper houden: een poortje onthoudt voor wie het openstaat.
  const wensen = { zonderTrappen: r.metLift, metKaart: true };
  Object.assign(r.loper, beginRoute(plek, route, r.tempo, hoek, wensen), { omwegen: GEEN_EIGEN_OMWEG });
  r.fase = 'loopt';
}

export function begin(r: Reiziger, stap: Stap, wereld: Loopwereld) {
  Object.assign(r, { stap, omweg: false, nog: stap.duur, mislukt: 0, gebaarNog: 0 });
  if (ver(r.loper.plek, stap.doel) < 0.3 && Math.abs(r.loper.plek.y - stap.doel.y) < 0.3) volg(r, [r.loper.plek, stap.doel]);
  else vraagWeg(r, stap, wereld);
}

export function tempoOp(r: Reiziger, navigatie: RustigeNavigatie): number {
  const vloer = navigatie.vloerBij(r.loper.plek);
  const soort = vloer?.soort;
  if (soort === 'roltrap') {
    // Bij het begin en het eind loop je zelf, en ook als je ergens achter blijft haken.
    const hoogte = [r.loper.route[r.loper.volgende - 1], r.loper.route[r.loper.volgende]].map((punt) => punt?.y ?? Infinity);
    const midden = hoogte.every((y) => Math.abs(y - r.loper.plek.y) > BIJ_EIND_M);
    return r.staatOpRoltrap && !r.omweg && midden && r.loper.stil < 0.5 ? TEMPO.stil : r.tempo * TEMPO.roltrap;
  }
  return soort === 'trap' ? r.tempo * TEMPO.trap : r.tempo;
}

/** Wie voorop loopt, houdt in als er iemand achterblijft. */
function wachtOpAnderen(r: Reiziger, { leden }: Gezelschap): number {
  const verste = Math.max(...leden.map(({ loper }) => ver(loper.plek, r.loper.plek)));
  return verste > ACHTER_M ? 0.4 : 1;
}

/** Wie voorop loopt, gaat niet opzij voor zijn eigen gezelschap: dat gaat opzij voor hem. */
function zonderEigen(drukte: Drukte, { leden }: Gezelschap): Drukte {
  const eigen = new Set<Omstander>(leden.map(({ loper }) => loper));
  return { ...drukte, rond: (plek, afstand, bezoek) => drukte.rond(plek, afstand, (ander) => void (eigen.has(ander) || bezoek(ander))) };
}

function loop(r: Reiziger, stap: Stap, sec: number, wereld: Loopwereld) {
  const { navigatie } = wereld;
  // Door de deur van een trein gaat ieder voor zich.
  const samen = r.rit ? null : r.gezelschap;
  const drukte = samen ? zonderEigen(wereld.drukte, samen) : wereld.drukte;
  r.loper.tempo = tempoOp(r, navigatie) * (samen ? wachtOpAnderen(r, samen) : 1);
  if (navigatie.vloerBij(r.loper.plek)?.stroom) r.loper.terug = false;
  if (!r.loper.lift && vindTrapTerug(r, navigatie) === 'verdwaald') return vraagWeg(r, stap, wereld);
  const eraf = r.loper.lift || r.omweg ? null : wegVanTrap(r.loper, navigatie);
  if (eraf) {
    volg(r, [r.loper.plek, eraf]);
    r.omweg = true;
  }
  const voortgang = loopRoute(r.loper, sec, { ...wereld, drukte });
  if (r.omweg && voortgang !== 'onderweg') {
    r.omweg = false;
    return vraagWeg(r, stap, wereld);
  }
  if (voortgang === 'klaar') [r.fase, r.thuis, r.gebaarNog] = ['is er', r.loper.plek, 0];
  if (voortgang !== 'vast') return;
  r.mislukt++;
  if (r.mislukt < MEESTE_MISLUKT) vraagWeg(r, stap, wereld);
  else r.stap = null;
}

export function draai(r: Reiziger, naar: number, sec: number): boolean {
  const over = kortsteDraai(naar - r.loper.hoek);
  r.loper.hoek += klem(over, -DRAAI_PER_SEC * sec, DRAAI_PER_SEC * sec);
  return Math.abs(over) < GEDRAAID;
}

/** Schuift door in de rij, of gaat terug naar zijn plek als hij opzij is geduwd. */
function houdPlek(r: Reiziger, stap: Stap, { plekken }: Loopwereld, ik: Plaats): boolean {
  if (stap.rij !== undefined) {
    const { plek } = plekken.rij.plaats(r.nr, stap.rij);
    if (ver(plek, stap.doel) > 0.1) {
      stap.doel = plek;
      plekken.neem(r.nr, plek);
      volg(r, [r.loper.plek, plek]);
      return false;
    }
  }
  if (ver(r.loper.plek, r.thuis) < WEGGEDUWD_M || ver(ik, r.thuis) < 1.1) return true;
  volg(r, [r.loper.plek, r.thuis]);
  return false;
}

/** Gaat zitten, en staat aan het eind weer op. Loop je er net langs, dan wacht iemand daar even mee. */
function zitOfSta(r: Reiziger, doel: Plaats, gedraaid: boolean, sec: number, ik: Plaats) {
  const halverwege = r.zit > 0 && r.zit < 1;
  if (!halverwege && ver(ik, doel) < RUIMTE_BIJ_BANK_M && Math.abs(ik.y - doel.y) < 1) return;
  if (r.nog <= 0) r.zit = Math.max(0, r.zit - sec / DUUR.opstaan);
  else if (gedraaid || r.zit > 0) r.zit = Math.min(1, r.zit + sec / DUUR.zitten);
}

/** Staat, zit of wacht op zijn beurt. Geeft waar als iemand hier klaar is. */
function wees(r: Reiziger, stap: Stap, sec: number, wereld: Loopwereld, ik: Plaats): boolean {
  if (r.zit === 0 && !houdPlek(r, stap, wereld, ik)) return false;
  r.loper.vx = r.loper.vz = 0;
  const gedraaid = draai(r, stap.doel.hoek + (stap.naarSpoor && r.gezelschap ? Math.PI : 0), sec);
  const aanDeBeurt = stap.rij === undefined || wereld.plekken.rij.plaats(r.nr, stap.rij).nummer === 0;
  if (aanDeBeurt) r.nog -= sec;
  if (stap.zitje) zitOfSta(r, stap.doel, gedraaid, sec, ik);
  kiesGebaar(r, stap, aanDeBeurt, sec, wereld.toeval);
  return r.nog <= 0 && r.zit === 0;
}

/** Zet iemand een stukje verder in de tijd. Geeft waar als die iets nieuws mag gaan doen. */
export function leef(r: Reiziger, sec: number, wereld: Loopwereld, ik: Plaats): boolean {
  const { stap } = r;
  if (!stap) return true;
  if (r.fase === 'loopt') loop(r, stap, sec, wereld);
  else if (r.fase === 'is er') return wees(r, stap, sec, wereld, ik);
  else r.loper.vx = r.loper.vz = 0;
  return false;
}

/** Zet om hoe iemand beweegt naar hoe die eruitziet. `van` is waar iemand net nog was. */
export function werkHoudingBij(
  r: Reiziger, van: Plaats, sec: number, { navigatie, poortjes }: Pick<Loopwereld, 'navigatie'> & { poortjes: Pick<Poortjes, 'lezer'> },
) {
  const { loper: { plek, hoek }, stap, houding, zit } = r;
  const vloer = navigatie.vloerBij(plek);
  const [mx, mz] = vloer?.stroom ?? [0, 0];
  const tempo = sec > 0 ? Math.hypot((plek.x - van.x) / sec - mx, (plek.z - van.z) / sec - mz) : houding.snelheid;
  const loopt = tempo > 0.12;
  const deel = vloeiend(zit);
  const stoel = stap?.zitje ?? plek;
  const trap = vloer?.soort === 'trap' || vloer?.soort === 'roltrap' || loopt ? navigatie.trapBij(plek) : null;
  Object.assign(houding, {
    x: meng(plek.x, stoel.x, deel), y: plek.y, z: meng(plek.z, stoel.z, deel), hoek,
    snelheid: loopt ? Math.min(tempo, r.zwart ? Infinity : r.tempo * 1.3) : 0,
    zit: zit > 0 && r.nog > 0,
    gebaar: loopt ? 'lopen' : r.gebaar === 'lopen' || r.loper.poort ? 'staan' : r.gebaar,
    blik: loopt ? 0 : houding.blik,
    reik: r.fase === 'is er' ? stap?.reik : undefined,
    lezer: poortjes.lezer(r.loper),
    trap: trap ?? undefined,
  });
}
