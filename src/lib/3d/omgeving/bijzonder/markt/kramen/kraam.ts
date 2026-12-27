import { DOEK_BLAUW, DOEK_GEEL, DOEK_WIT, HOUT, METAAL, OKER, ORGELGROEN, ROOD, ROOM, UNIFORM } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Plek3, Verf } from '../vorm/typen';
import { blok, plaatje, veelhoek, zuil } from '../vorm/vormen';
import { KRAAM, type Soort } from './maten';
import { ACHTER, bouwAchterwand, bouwKleding, bouwTafel, HALF, VOOR } from './waren';

const DOEK: Readonly<Record<Soort, Verf>> = { groente: ORGELGROEN, kaas: DOEK_GEEL, brood: ROOD, stof: DOEK_BLAUW };
/** Kleed rond de tafel. */
const KLEED: Readonly<Record<Soort, Verf>> = { groente: ORGELGROEN, kaas: OKER, brood: ROOM, stof: UNIFORM };
const { diep, hoog, nok, luifel, tafel } = KRAAM;
const BANEN = 6;

/** Vlak dat je van twee kanten ziet. */
function doek(m: Metselaar, hoeken: readonly Plek3[], verf: Verf) {
  m.vlak(hoeken, verf);
  m.vlak([...hoeken].reverse(), verf);
}

/** Gestreept dak met een overstek aan de voorkant en een rand eraan. */
function dak(m: Metselaar, kleur: Verf) {
  const stap = (2 * HALF) / BANEN;
  const voor = diep / 2 + luifel;
  for (let i = 0; i < BANEN; i++) {
    const [x0, x1] = [-HALF + i * stap, -HALF + (i + 1) * stap];
    const verf = i % 2 ? DOEK_WIT : kleur;
    m.vlak([[x0, hoog - 0.1, voor], [x1, hoog - 0.1, voor], [x1, nok, 0], [x0, nok, 0]], verf);
    m.vlak([[x1, hoog, -diep / 2], [x0, hoog, -diep / 2], [x0, nok, 0], [x1, nok, 0]], verf);
    doek(m, [[x0, hoog - 0.34, voor], [x1, hoog - 0.34, voor], [x1, hoog - 0.1, voor], [x0, hoog - 0.1, voor]], verf);
  }
  // De onderkant van het doek is niet gestreept.
  m.vlak([[-HALF, nok - 0.01, 0], [HALF, nok - 0.01, 0], [HALF, hoog - 0.11, voor], [-HALF, hoog - 0.11, voor]], DOEK_WIT);
  m.vlak([[-HALF, hoog - 0.01, -diep / 2], [HALF, hoog - 0.01, -diep / 2], [HALF, nok - 0.01, 0], [-HALF, nok - 0.01, 0]], DOEK_WIT);
}

/** Een lege kraam: het doek, de achterwand, twee palen en een kale tafel. Hij geeft ook de schaduw van een volle kraam. */
function bouwLeeg(m: Metselaar, kleur: Verf) {
  const voor = diep / 2 + luifel;
  const plat: Plek3[] = [[-HALF, hoog - 0.34, voor], [HALF, hoog - 0.34, voor], [HALF, nok, 0], [-HALF, nok, 0]];
  doek(m, plat, kleur);
  m.vlak([[HALF, 0.05, -diep / 2], [-HALF, 0.05, -diep / 2], [-HALF, nok, 0], [HALF, nok, 0]], DOEK_WIT);
  blok(m, [-HALF + 0.08, 0.06, 0], [HALF - 0.08, tafel, VOOR], HOUT);
  for (const x of [-HALF + 0.03, HALF - 0.03]) plaatje(m, x, 0.02, 0, hoog, diep / 2 - 0.05, METAAL);
}

/** De kraam zelf, met de waren op tafel. Hij kijkt naar voren (z). */
export function bouwKraam(m: Metselaar, soort: Soort) {
  m.laag('ver', () => bouwLeeg(m, DOEK[soort]));
  m.laag('klein', () => bouwBeeld(m, soort));
}

function bouwBeeld(m: Metselaar, soort: Soort) {
  dak(m, DOEK[soort]);
  // De achterste palen zitten achter het zeil.
  for (const x of [-HALF + 0.03, HALF - 0.03]) zuil(m, veelhoek(3, 0.02, x, diep / 2 - 0.05), 0, hoog + 0.05, METAAL, { dek: null });
  doek(m, [[-HALF, 0.05, -diep / 2], [HALF, 0.05, -diep / 2], [HALF, hoog, -diep / 2], [-HALF, hoog, -diep / 2]], DOEK_WIT);
  // Kleed tot vlak boven de grond.
  blok(m, [-HALF + 0.08, 0.06, ACHTER - 0.05], [HALF - 0.08, tafel, VOOR + 0.05], KLEED[soort], HOUT);
  bouwTafel(m, soort);
  if (soort === 'stof') bouwKleding(m);
  else bouwAchterwand(m, soort);
}
