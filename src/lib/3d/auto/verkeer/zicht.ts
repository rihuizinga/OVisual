import type { Houding } from '../../wereld/typen';
import { afstandTot, type Rechthoek } from '../plek/rechthoek';
import type { Pad } from './pad';
import type { Padplek } from './rijnet';

/** Zo rustig remt het verkeer als het iets ziet aankomen, en zo hard als het moet. */
export const [RUSTIG_MS2, HARD_MS2] = [2.4, 6];
const [ZICHT_MIN_M, ZICHT_MAX_M, STAP_M] = [6, 34, 0.7];
/** Zoveel meter blijft er vrij voor een mens en achter een andere auto. */
const [MENS_M, AUTO_M] = [1.8, 1.7];
/** Naast de auto blijft er zoveel vrij. */
const [MENS_OPZIJ_M, AUTO_OPZIJ_M] = [0.55, 0.22];
/** Zo ver vooruit kijken we waar iemand of een bus dan is. */
const VOORUIT_S = 1.8;
/** Voor mensen kijken we zo ver, in deze stapjes. */
const [MENS_VOORUIT_S, TIK_S] = [2.6, 0.25];
/** Wie langs de zijkant loopt, telt pas als hij er bijna tegenaan komt. */
const ZIJKANT_M = 0.2;

export type Mens = Pick<Houding, 'x' | 'y' | 'z' | 'hoek' | 'snelheid'>;

/** Iets dat rijdt of stilstaat op straat: een auto, bus of tram. */
export interface Voertuig extends Rechthoek {
  hoek: number;
  snelheid: number;
  /** Bussen en trams gaan voor: we wachten ook als ze pas straks op onze weg komen. */
  gaatVoor?: boolean;
}

/** Zo hard mag je nog als je over `ruimte` meter met `daar` moet rijden. */
export const remsnelheid = (ruimte: number, daar = 0, rem = RUSTIG_MS2) => Math.sqrt(daar ** 2 + 2 * rem * Math.max(0, ruimte));

/** Komt iemand op deze plek van de weg, in de tijd dat de auto er langs rijdt? Van `van` tot `tot`, in seconden. */
function inDeWeg({ x, z, hoek }: Padplek, mens: Mens, [van, tot]: readonly [number, number], half: number): boolean {
  const [s, c, ms, mc] = [Math.sin(hoek), Math.cos(hoek), Math.sin(mens.hoek) * mens.snelheid, Math.cos(mens.hoek) * mens.snelheid];
  const daar = (sec: number) => {
    const [dx, dz] = [mens.x + ms * sec - x, mens.z - mc * sec - z];
    return Math.abs(dx * s - dz * c) <= STAP_M && Math.abs(dx * c + dz * s) < half;
  };
  for (let sec = van; sec < tot; sec += TIK_S) if (daar(sec)) return true;
  return daar(tot);
}

function vooruit(voertuig: Voertuig, sec: number): Rechthoek {
  const weg = voertuig.snelheid * sec;
  return { ...voertuig, x: voertuig.x + voertuig.langs[0] * weg, z: voertuig.z + voertuig.langs[1] * weg };
}

interface Kijker {
  pad: Pad;
  /** Hoe ver de voorbumper is. */
  langs: number;
  snelheid: number;
  halfBreed: number;
  lang: number;
  /** Heeft hij al lang gewacht op een bus die ook op hem wacht, dan telt alleen nog waar die bus nu staat. */
  ongeduldig: boolean;
}

/** Hoe hard deze auto mag voor wie en wat er op zijn weg is. */
export function snelheidVoor(
  { pad, langs, snelheid, halfBreed, lang, ongeduldig }: Kijker, mensen: readonly Mens[], voertuigen: readonly Voertuig[],
): number {
  const zicht = Math.min(ZICHT_MAX_M, ZICHT_MIN_M + snelheid + snelheid ** 2 / (2 * RUSTIG_MS2));
  const hier = pad.plekOp(langs);
  const bij = (x: number, z: number, extra: number) => Math.hypot(x - hier.x, z - hier.z) < zicht + extra;
  const lopers = mensen.filter(({ x, z }) => bij(x, z, 8));
  const wagens = voertuigen.filter(({ x, z, halfLang }) => bij(x, z, halfLang + 12));
  let top = Infinity;
  if (lopers.length + wagens.length === 0) return top;
  const tempo = Math.max(1.5, snelheid);
  /** Wanneer de hele auto, van voorbumper tot achterbumper, op dit stukje weg is. */
  const tijd = (ver: number) => [Math.max(0, ver), ver + lang].map((weg) => Math.min(MENS_VOORUIT_S, weg / tempo)) as [number, number];
  const lopend = lopers.filter((mens) => mens.snelheid > 0.2);
  for (let ver = -lang; ver < 0 && lopend.length > 0; ver += STAP_M) {
    const plek = pad.plekOp(langs + ver);
    if (lopend.some((mens) => inDeWeg(plek, mens, tijd(ver), halfBreed + ZIJKANT_M))) return 0;
  }
  for (let ver = 0; ver < zicht; ver += STAP_M) {
    const plek = pad.plekOp(langs + ver);
    const straks = Math.min(VOORUIT_S, ver / tempo);
    const half = halfBreed + MENS_OPZIJ_M;
    if (lopers.some((mens) => inDeWeg(plek, mens, [0, 0], half) || inDeWeg(plek, mens, tijd(ver), half))) {
      return Math.min(top, remsnelheid(ver - MENS_M, 0, ver < 12 ? HARD_MS2 : RUSTIG_MS2));
    }
    for (const wagen of wagens) {
      const raak = (vlak: Rechthoek) => afstandTot(vlak, [plek.x, plek.z]) < halfBreed + AUTO_OPZIJ_M;
      const nu = raak(wagen);
      if (!nu && !(wagen.gaatVoor && !ongeduldig && raak(vooruit(wagen, straks)))) continue;
      // Rijdt hij dezelfde kant op, dan rijd je erachteraan.
      const mee = nu ? Math.max(0, wagen.snelheid * Math.cos(wagen.hoek - plek.hoek)) : 0;
      top = Math.min(top, remsnelheid(ver - AUTO_M, mee, ver < 8 ? HARD_MS2 : RUSTIG_MS2));
    }
    if (top < Infinity) return top;
  }
  return top;
}
