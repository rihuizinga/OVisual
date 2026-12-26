import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Omstander, RustigeNavigatie } from '../../navigatie';
import { opzij, voorbij, type Poortmaat } from '../../navigatie/vloeren/poort';
import { SPRONG, springOver } from '../../personage/beweging/springen/baan';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';
import type { Zwartrit } from './typen';

/** Bovenkant van de deurtjes. */
const HOOG_M = 1.14;
/** Zo ver na het poortje loopt iemand weer gewoon. */
const NA_M = 0.35;
const [AANLOOP_MS, STEVIG_MS, INHAAL_MS] = [1.4, 1.6, 2.1];
const [TREKT_AAN, SCHUIF_MS, DRAAI_PER_SEC] = [3, 0.9, 6];
/** Zo recht moet iemand voor het poortje staan, en zo scheef mag die beginnen. */
const [RECHT_M, SCHEEF_M] = [0.1, 0.5];
/** Zo dicht loopt iemand achter een ander aan, en van zo ver kan die nog mee. */
const [ACHTER_M, AANSLUIT_M] = [0.5, 1.75];
/** Rond de sprong moet het leeg zijn: opzij voor de benen, en waar iemand landt. */
const [LEEG_M, LANDING_M, RECHTS_M] = [1.05, 0.8, 0.9];
const [STRAKS_SEC, VOOR_JOU_M] = [[0, 0.6, 1.2], 0.9];
/** Duurt het te lang, dan checkt iemand toch maar gewoon in. */
const GEDULD_SEC = 6;
const DICHT_SEC = 0.6;
const [RUIMTE_M, AANLOOP_VRIJ_M] = [0.6, 0.72];

export type Stand = 'gewoon' | 'bezig' | 'poortje over' | 'klaar';

interface Omgeving {
  navigatie: RustigeNavigatie;
  /** Iedereen die er is, ook de speler. */
  anderen: readonly Omstander[];
  speler: Omstander;
}

const punt = ({ x, z, rx, rz }: Poortmaat, langs: number, zij: number, y: number): Plaats =>
  ({ x: x + rx * langs - rz * zij, y, z: z + rz * langs + rx * zij });
const ver = (a: Plaats, b: Plaats) => (Math.abs(a.y - b.y) > 1.2 ? Infinity : Math.hypot(a.x - b.x, a.z - b.z));

/** Zet iemand op de lijn door het poortje, zonder op de deurtjes te letten. */
function zet({ loper }: Reiziger, { poort: { poort: { maat }, beurt: { kant } } }: Zwartrit, langs: number, sec: number) {
  const zij = opzij(maat, loper.plek);
  // Nog niet recht ervoor? Dan eerst opzij, anders loop je door het kastje.
  const hier = voorbij(maat, loper.plek) * kant;
  const recht = Math.abs(zij) > RECHT_M && hier < -maat.diep ? Math.min(langs, Math.max(hier, -maat.diep - 0.1)) : langs;
  const naar = punt(maat, recht * kant, zij - Math.sign(zij) * Math.min(Math.abs(zij), SCHUIF_MS * sec), loper.plek.y);
  if (sec > 0) [loper.vx, loper.vz] = [(naar.x - loper.plek.x) / sec, (naar.z - loper.plek.z) / sec];
  const draai = kortsteDraai(Math.atan2(maat.rx * kant, -maat.rz * kant) - loper.hoek);
  loper.hoek += Math.sign(draai) * Math.min(Math.abs(draai), DRAAI_PER_SEC * sec);
  loper.plek = naar;
}

const versnel = (rit: Zwartrit, naar: number, sec: number) =>
  (rit.vaart += Math.sign(naar - rit.vaart) * Math.min(Math.abs(naar - rit.vaart), TREKT_AAN * sec));

function isVrij(r: Reiziger, { poort: { poort: { maat }, beurt: { kant } } }: Zwartrit, { anderen, speler }: Omgeving): boolean {
  const { y } = r.loper.plek;
  // De benen zwaaien over het kastje rechts, dus ook daarnaast mag niemand lopen.
  const [midden, rechts] = [punt(maat, 0, 0, y), punt(maat, 0, RECHTS_M * kant, y)];
  const landing = punt(maat, (maat.diep + NA_M) * kant, 0, y);
  return anderen.every((ander) => ander === r.loper || STRAKS_SEC.every((sec) => {
    // Een sprong stopt niet halverwege: kijk ook waar iedereen zo meteen is.
    const { x, z } = ander.plek;
    const plek = { x: x + ander.vx * sec, y: ander.plek.y, z: z + ander.vz * sec };
    const extra = ander === speler ? VOOR_JOU_M : 0;
    return ver(plek, midden) > LEEG_M && ver(plek, rechts) > LEEG_M && ver(plek, landing) > LANDING_M + extra;
  }));
}

/** Loopt naar het dichte poortje en springt er in één keer overheen. */
function spring(r: Reiziger, rit: Zwartrit, sec: number, omgeving: Omgeving): Stand {
  const { poort: { maat, vloer }, beurt: { kant } } = rit.poort;
  const langs = voorbij(maat, r.loper.plek) * kant;
  if (rit.fase === 'nadert') {
    const [over, dicht] = [-SPRONG.voor - langs, vloer.open?.() === false];
    rit.sec = dicht ? rit.sec + sec : 0;
    if (rit.poort.fase !== 'rij') return 'klaar';
    // Staat er iemand in de aanloop, dan checkt die maar gewoon in.
    const begin = punt(maat, -SPRONG.voor * kant, 0, r.loper.plek.y);
    if (omgeving.anderen.some((ander) => ander !== r.loper && ver(ander.plek, begin) < AANLOOP_VRIJ_M)) return 'klaar';
    // Pas de laatste meters gaat het anders dan bij wie gewoon incheckt.
    if (langs < -maat.diep - 1.4 || Math.abs(opzij(maat, r.loper.plek)) > SCHEEF_M) return 'gewoon';
    rit.voortgang += sec;
    if (rit.voortgang > GEDULD_SEC) return 'klaar';
    const mag = rit.sec > DICHT_SEC && Math.abs(opzij(maat, r.loper.plek)) < RECHT_M && isVrij(r, rit, omgeving);
    versnel(rit, over > 0.3 || mag ? AANLOOP_MS : 0, sec);
    const stap = Math.min(Math.max(over, 0), rit.vaart * sec);
    zet(r, rit, langs + stap, sec);
    if (over > stap + 0.02) return 'bezig';
    if (!mag) {
      rit.vaart = 0;
      return 'bezig';
    }
    Object.assign(rit, { fase: 'erdoor', voortgang: 0, begin: rit.vaart });
    return 'bezig';
  }
  rit.voortgang = Math.min(1, rit.voortgang + sec / SPRONG.duur);
  zet(r, rit, springOver(rit.voortgang, rit.begin), sec);
  r.houding.sprong = { voortgang: rit.voortgang, midden: { x: maat.x, z: maat.z }, hoog: HOOG_M };
  if (rit.voortgang < 1) return rit.voortgang > 0.5 ? 'poortje over' : 'bezig';
  Object.assign(rit, { fase: 'verder', vaart: AANLOOP_MS });
  r.houding.sprong = undefined;
  return 'poortje over';
}

/** Loopt vlak achter iemand aan die wel heeft ingecheckt. */
function glip(r: Reiziger, rit: Zwartrit, sec: number, { speler }: Omgeving): Stand {
  const { poort: { maat, rij }, beurt: { kant } } = rit.poort;
  const [voor, langs] = [rit.achter!, voorbij(maat, r.loper.plek) * kant];
  const daar = voorbij(maat, voor.plek) * kant;
  const gang = voor.poort?.poort.vloer === rit.poort.poort.vloer ? voor.poort : null;
  if (rit.fase === 'nadert') {
    if (!gang || rij.indexOf(rit.poort.beurt) !== 1 || rit.poort.fase !== 'rij') return 'klaar';
    if (gang.fase !== 'door') return 'gewoon';
    if (daar - langs > AANSLUIT_M || daar > -0.2 || Math.abs(opzij(maat, r.loper.plek)) > SCHEEF_M) return 'klaar';
    rit.fase = 'erdoor';
  }
  // Is de ander er al uit voordat je binnen bent, dan is het te laat.
  if (!gang && langs < -maat.diep + 0.3) return 'klaar';
  versnel(rit, gang ? Math.min(INHAAL_MS, Math.max(0.3, 1.4 + (daar - ACHTER_M - langs) * 3)) : STEVIG_MS, sec);
  // Sta jij in de weg, dan wacht die even.
  if (ver(speler.plek, punt(maat, (langs + 0.3) * kant, 0, r.loper.plek.y)) < RUIMTE_M) rit.vaart = 0;
  const stap = rit.vaart * sec;
  zet(r, rit, Math.max(langs, gang ? Math.min(langs + stap, daar - ACHTER_M) : langs + stap), sec);
  if (langs > maat.diep) rit.fase = 'verder';
  return langs > 0 ? 'poortje over' : 'bezig';
}

/** Nog een paar passen rechtuit, tot iemand helemaal uit het poortje is. */
function loopUit(r: Reiziger, rit: Zwartrit, sec: number, { anderen, navigatie }: Omgeving): Stand {
  const { maat } = rit.poort.poort;
  const { kant } = rit.poort.beurt;
  const langs = voorbij(maat, r.loper.plek) * kant;
  const buiten = langs >= maat.diep + NA_M && navigatie.vloerBij(r.loper.plek);
  if (buiten) return 'klaar';
  const verder = punt(maat, (langs + 0.3) * kant, 0, r.loper.plek.y);
  const vol = anderen.some((ander) => ander !== r.loper && ver(ander.plek, verder) < RUIMTE_M);
  versnel(rit, vol ? 0 : STEVIG_MS, sec);
  zet(r, rit, langs + rit.vaart * sec, sec);
  return 'poortje over';
}

/** Zet een zwartrijder een stukje verder. Bij `gewoon` en `klaar` gelden weer de gewone regels. */
export function gaVerder(r: Reiziger, rit: Zwartrit, sec: number, omgeving: Omgeving): Stand {
  // De plek in de rij blijft bezet: anders komt de volgende er al aan.
  rit.poort.beurt.weg = 0;
  if (rit.fase !== 'erdoor' && r.aandacht) return rit.fase === 'nadert' ? 'klaar' : loopUit(r, rit, sec, omgeving);
  if (rit.fase === 'verder') return loopUit(r, rit, sec, omgeving);
  return rit.soort === 'springt' ? spring(r, rit, sec, omgeving) : glip(r, rit, sec, omgeving);
}
