import type { Dek, Dwarswand, Langswand, Omtrek, Scherm, Stoelplek, Treinplan } from './typen';

/** Een treindeel en waar het begint, in meters vanaf de neus. */
export interface Binnendeel {
  begin: number;
  omtrek: Omtrek;
  plan: Pick<Treinplan, 'lengte' | 'dekken' | 'dwarswanden' | 'langswanden' | 'schermen'>;
}

interface Binnenplek {
  langs: number;
  opzij: number;
  hoogte: number;
}

/** Zo dik rekenen we een wand aan elke kant: een camera die in stappen zoekt, slaat hem dan niet over. */
const [DWARS_M, LANGS_M] = [0.15, 0.12];
/** Zo ver blijft de camera van de zijwand; de bekleding is op de hoeken rond. */
const ZIJWAND_M = 0.12;
/** Een vloer of plafond is plat getekend; zo ver eronder en erboven hoort er niemand. */
const [PLAFOND_ONDER_M, PLAFOND_BOVEN_M, VLOER_ONDER_M, VLOER_BOVEN_M] = [0.05, 0.3, 0.3, 0.1];

/** Een infobord aan het plafond, met de ruimte eromheen: vlak ervoor vult het je hele beeld. */
const BORD_M = { langs: 0.35, opzij: 0.68, hoogte: 0.32 };

const tussen = (waarde: number, van: number, tot: number) => waarde > van && waarde < tot;

function inDek({ van, tot, links, rechts, vloer, plafond, alleen }: Dek, { langs, opzij, hoogte }: Binnenplek): boolean {
  if (!tussen(langs, van, tot) || !tussen(opzij, links, rechts)) return false;
  return (alleen !== 'vloer' && tussen(hoogte, plafond - PLAFOND_ONDER_M, plafond + PLAFOND_BOVEN_M))
    || (alleen !== 'plafond' && tussen(hoogte, vloer - VLOER_ONDER_M, vloer + VLOER_BOVEN_M));
}

function inDwarswand({ langs: plek, onder, boven, links, rechts, gat, glas }: Dwarswand, { langs, opzij, hoogte }: Binnenplek): boolean {
  if (glas || Math.abs(langs - plek) > DWARS_M || !tussen(opzij, links, rechts) || !tussen(hoogte, onder, boven)) return false;
  return !gat || Math.abs(opzij) > gat.half || hoogte > gat.boven;
}

function inLangswand({ van, tot, opzij: plek, onder, boven, glas }: Langswand, { langs, opzij, hoogte }: Binnenplek): boolean {
  if (glas || Math.abs(opzij - plek) > LANGS_M || !tussen(langs, van, tot)) return false;
  const deel = (langs - van) / (tot - van);
  return tussen(hoogte, onder[0] + (onder[1] - onder[0]) * deel, boven[0] + (boven[1] - boven[0]) * deel);
}

const bijScherm = (scherm: Scherm, { langs, opzij, hoogte }: Binnenplek) => Math.abs(langs - scherm.langs) < BORD_M.langs
  && Math.abs(opzij - scherm.opzij) < BORD_M.opzij && Math.abs(hoogte - scherm.hoogte) < BORD_M.hoogte;

/** Is dit vrije lucht in de trein? Niet achter een wand, tussen twee dekken of boven het plafond: daar hoort de camera niet. */
export function maakBinnenruimte(delen: readonly Binnendeel[]): (plek: Binnenplek) => boolean {
  return ({ langs, opzij, hoogte }) => {
    const deel = delen.find(({ begin, plan }) => langs >= begin && langs <= begin + plan.lengte);
    if (!deel) return false;
    const plek = { langs: langs - deel.begin, opzij, hoogte };
    if (Math.abs(opzij) > deel.omtrek.breedte(plek.langs, hoogte) - ZIJWAND_M) return false;
    const { dekken, dwarswanden, langswanden, schermen } = deel.plan;
    return !dekken.some((dek) => inDek(dek, plek)) && !dwarswanden.some((wand) => inDwarswand(wand, plek))
      && !langswanden.some((wand) => inLangswand(wand, plek)) && !schermen.some((scherm) => bijScherm(scherm, plek));
  };
}

/** Halve maten van een stoel, en hoe hoog de rugleuning is. */
const STOEL_M = { langs: 0.3, opzij: 0.24, hoog: 1.2 };

/** Is deze plek in een stoel? Zo weet een tik dat hij de stoel raakt en niet de vloer erachter. */
export function maakStoelruimte(stoelen: readonly Stoelplek[]): (plek: Binnenplek) => boolean {
  const perMeter = new Map<number, Stoelplek[]>();
  for (const stoel of stoelen) {
    for (let meter = Math.floor(stoel.langs - STOEL_M.langs); meter <= Math.floor(stoel.langs + STOEL_M.langs); meter++) {
      perMeter.set(meter, [...(perMeter.get(meter) ?? []), stoel]);
    }
  }
  return ({ langs, opzij, hoogte }) => (perMeter.get(Math.floor(langs)) ?? []).some((stoel) =>
    Math.abs(langs - stoel.langs) < STOEL_M.langs && Math.abs(opzij - stoel.opzij) < STOEL_M.opzij
    && tussen(hoogte, stoel.hoogte, stoel.hoogte + STOEL_M.hoog));
}
