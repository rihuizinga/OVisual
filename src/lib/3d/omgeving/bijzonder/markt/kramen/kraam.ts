import { DOEK_BLAUW, DOEK_GEEL, DOEK_WIT, HOUT, METAAL, OKER, ORGELGROEN, ROOD, ROOM, UNIFORM } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { STOF, type Plek3, type Verf } from '../vorm/typen';
import { blok, veelhoek, zuil } from '../vorm/vormen';
import { KRAAM, type Soort } from './maten';
import { ACHTER, bouwAchterwand, bouwKleding, bouwTafel, HALF, VOOR } from './waren';

const zeil = ({ kleur }: Verf): Verf => ({ kleur, stof: STOF.zeil });
const ZEIL: Readonly<Record<Soort, Verf>> = {
  groente: zeil(ORGELGROEN), kaas: zeil(DOEK_GEEL), brood: zeil(ROOD), stof: zeil(DOEK_BLAUW),
};
/** Kleed rond de tafel. */
const KLEED: Readonly<Record<Soort, Verf>> = { groente: ORGELGROEN, kaas: OKER, brood: ROOM, stof: UNIFORM };
const { diep, hoog, nok, luifel, tafel } = KRAAM;

/** Vlak dat je van twee kanten ziet. */
function doek(m: Metselaar, hoeken: readonly Plek3[], verf: Verf) {
  m.vlak(hoeken, verf);
  m.vlak([...hoeken].reverse(), verf);
}

/** Gestreept dak met een overstek aan de voorkant en een rand eraan. Van onderen is het wit. */
function dak(m: Metselaar, verf: Verf) {
  const [voor, achter] = [diep / 2 + luifel, -diep / 2];
  const vooraan: Plek3[] = [[-HALF, hoog - 0.1, voor], [HALF, hoog - 0.1, voor], [HALF, nok, 0], [-HALF, nok, 0]];
  const achteraan: Plek3[] = [[HALF, hoog, achter], [-HALF, hoog, achter], [-HALF, nok, 0], [HALF, nok, 0]];
  for (const helft of [vooraan, achteraan]) {
    m.vlak(helft, verf);
    m.vlak(helft.map(([x, y, z]): Plek3 => [x, y - 0.01, z]).reverse(), DOEK_WIT);
  }
  doek(m, [[-HALF, hoog - 0.34, voor], [HALF, hoog - 0.34, voor], [HALF, hoog - 0.1, voor], [-HALF, hoog - 0.1, voor]], verf);
}

/** Wat er altijd staat: het zeil, de achterwand en de twee voorste palen. De achterste palen zitten achter de wand. */
function bouwFrame(m: Metselaar, soort: Soort) {
  dak(m, ZEIL[soort]);
  for (const x of [-HALF + 0.03, HALF - 0.03]) zuil(m, veelhoek(3, 0.02, x, diep / 2 - 0.05), 0, hoog + 0.05, METAAL, { dek: null });
  doek(m, [[-HALF, 0.05, -diep / 2], [HALF, 0.05, -diep / 2], [HALF, hoog, -diep / 2], [-HALF, hoog, -diep / 2]], DOEK_WIT);
}

/** Tafel met een kleed tot vlak boven de grond, vol waren. */
function bouwVol(m: Metselaar, soort: Soort) {
  blok(m, [-HALF + 0.08, 0.06, ACHTER - 0.05], [HALF - 0.08, tafel, VOOR + 0.05], KLEED[soort], HOUT);
  bouwTafel(m, soort);
  if (soort === 'stof') bouwKleding(m);
  else bouwAchterwand(m, soort);
}

/** De kraam kijkt naar voren (z). Van ver en na sluitingstijd is de tafel kaal. */
export function bouwKraam(m: Metselaar, soort: Soort) {
  bouwFrame(m, soort);
  m.laag('ver', () => blok(m, [-HALF + 0.08, 0.06, 0], [HALF - 0.08, tafel, VOOR], HOUT));
  m.laag('klein', () => bouwVol(m, soort));
}
