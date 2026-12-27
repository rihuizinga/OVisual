import * as THREE from 'three';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { glad, Oppervlak } from '../../basis/oppervlak';
import { rechthoek } from '../../basis/stelsel';
import { doos, kanten, verf } from '../../basis/vormen';
import type { Deurwerk } from '../../bewegend/deuren';
import { DONKERSTAAL, licht, WIT } from '../../onderdelen/verven';
import { MOZAIEK_Y, PLEISTER, WIT_Y } from '../halwand';
import { zetGewoneDeur } from '../ingang/deur';
import { DEUR_HOOG } from '../ingang/deuren';
import { bouwDraaideur } from '../ingang/draaideur/bouw';
import { openingHalf } from '../ingang/draaideur/maten';
import { maakDeurmaat } from '../ingang/maat';
import { BOOG, BORDES, boogrand, GEMEENTEDEUREN, NAAD_V, PUI_V, RUIMTE, WEST_V } from './plan';

const { van, tot, hoog } = RUIMTE;
/** Rand van de boog: hoe ver naar binnen, en hoeveel groter de opening daar is. Zo krijgt hij een ronde lip. */
const LIP = [[0, 0.3], [0.05, 0.17], [0.13, 0.08], [0.3, 0], [WEST_V - PUI_V + 0.05, 0]] as const;
const LIP_M = LIP[0][1];
const STAPPEN = 28;

/** De gladde witte binnenkant van de boog. */
function lijst(): THREE.BufferGeometry {
  const vlak = new Oppervlak();
  const rand = ([diep, extra]: (typeof LIP)[number], i: number) => {
    // Met een hoek rond het midden van het ovaal blijft de rand overal even glad.
    const begin = Math.asin(BOOG.midden / (BOOG.hoog + extra));
    const hoek = -begin + ((Math.PI + begin * 2) * i) / STAPPEN;
    return [WEST_V - diep, BOOG.midden + Math.sin(hoek) * (BOOG.hoog + extra), BOOG.u + Math.cos(hoek) * (BOOG.half + extra)] as const;
  };
  for (let k = 1; k < LIP.length; k++) {
    for (let i = 1; i <= STAPPEN; i++) {
      vlak.vierhoek(
        [rand(LIP[k - 1]!, i - 1), rand(LIP[k - 1]!, i), rand(LIP[k]!, i), rand(LIP[k]!, i - 1)], [[0, 0], [1, 0], [1, 1], [0, 1]],
      );
    }
  }
  return vlak.bouw();
}

/** Stuk wand tussen twee hoogtes, met de boog eruit. */
function wandMetBoog(vlak: Oppervlak, v: number, [y0, y1]: readonly [number, number], extra = 0) {
  const stap = (tot - van) / 28;
  const stuk = (u: number, onder: readonly [number, number], boven: readonly [number, number]) => {
    if (boven[0] - onder[0] < 0.001 && boven[1] - onder[1] < 0.001) return;
    const b = u + stap;
    vlak.vierhoek(
      [[v, onder[0], u], [v, onder[1], b], [v, boven[1], b], [v, boven[0], u]],
      [[u, onder[0]], [b, onder[1]], [b, boven[1]], [u, boven[0]]],
    );
  };
  const klem = (y: number) => Math.min(y1, Math.max(y0, y));
  for (let i = 0; i < 28; i++) {
    const u = van + i * stap;
    const [[o0, b0], [o1, b1]] = [boogrand(u, extra), boogrand(u + stap, extra)];
    stuk(u, [y0, y0], [klem(o0), klem(o1)]);
    stuk(u, [klem(b0), klem(b1)], [y1, y1]);
  }
}

/** Glas met donkere stijlen, met openingen voor de twee deuren. */
function pui(plaats: Bouwplaats) {
  const glas = plaats.vlak('glas');
  const stijl = (u: number, onder: number) =>
    plaats.lak(kanten(doos([0.1, hoog - onder, 0.06], [PUI_V, onder, u], DONKERSTAAL), [0, 1, 4, 5]));
  let vanaf: number = BOOG.u - BOOG.half;
  const openingen = GEMEENTEDEUREN.map((deur) => [deur.u, openingHalf(deur)] as const).toSorted(([a], [b]) => a - b);
  for (const [hart, half] of [...openingen, [BOOG.u + BOOG.half, 0] as const]) {
    glas.wand([[PUI_V, vanaf], [PUI_V, hart - half]], 0, DEUR_HOOG, { onder: 1 });
    plaats.hindernis(rechthoek(PUI_V - 0.1, vanaf, PUI_V + 0.1, hart - half), 0, hoog);
    stijl(vanaf, 0);
    stijl(hart - half, 0);
    if (half > 0) stijl(hart, DEUR_HOOG);
    vanaf = hart + half;
  }
  glas.wand([[PUI_V, BOOG.u - BOOG.half], [PUI_V, BOOG.u + BOOG.half]], DEUR_HOOG, hoog, { onder: 1 });
  plaats.lak(kanten(doos([0.1, 0.08, BOOG.half * 2], [PUI_V, DEUR_HOOG, BOOG.u], DONKERSTAAL), [0, 1, 2, 3]));
}

/** Wanden en plafond boven het bordes, tot de naad waar de gemeentehal begint. */
function portaal(plaats: Bouwplaats) {
  const [midden, diep, breed] = [(van + tot) / 2, PUI_V - NAAD_V, tot - van];
  plaats.lak(
    kanten(doos([diep, 0.05, breed], [NAAD_V + diep / 2, hoog, midden], PLEISTER), [3]),
    ...[van + 0.1, tot - 0.1].map((u, i) =>
      kanten(doos([diep + 0.15, hoog, 0.08], [NAAD_V + diep / 2 - 0.075, 0, u], WIT), [i ? 5 : 4])),
    ...[-2.4, 0, 2.4].map((opzij) =>
      kanten(doos([2.4, 0.03, 0.14], [NAAD_V + diep / 2, hoog - 0.03, midden + opzij], licht('#fff4e2', 1)), [3])),
    // Het plafond van de gemeentehal is hoger dan dat van het portaal.
    kanten(doos([0.08, 0.8, breed], [NAAD_V + 0.04, hoog, midden], WIT), [1]),
  );
}

/** De boog met de pui, de draaideur en de gewone deur. */
export function bouwGemeentepui(plaats: Bouwplaats, deurwerk: Deurwerk) {
  plaats.laag = 'boven';
  plaats.lak(verf(glad(lijst()), PLEISTER));
  const binnen = new Oppervlak();
  wandMetBoog(binnen, PUI_V - 0.04, [0, hoog]);
  plaats.lak(verf(binnen.bouw(), PLEISTER));
  // Naast de boog zit de wand dicht, ook voor wie er schuin op afloopt.
  for (const kant of [-1, 1]) {
    const [a, b] = [BOOG.u + kant * (BOOG.half - 0.55), BOOG.u + kant * (BOOG.half + 0.25)];
    plaats.hindernis(rechthoek(PUI_V, Math.min(a, b), WEST_V + 0.05, Math.max(a, b)), 0, 9);
  }
  pui(plaats);
  for (const u of [van, tot]) plaats.hindernis(rechthoek(NAAD_V, u - 0.1, WEST_V, u + 0.1), 0, 9);
  portaal(plaats);
  plaats.vloer({ id: 'bordes-gemeente', soort: 'hal', laag: 'steen', ...BORDES, hoogte: () => 0 });
  plaats.plek({
    id: 'gemeente', soort: 'informatie', naam: 'Gemeente Delft', v: NAAD_V + 0.6, u: BOOG.u, y: 0, graden: 270, vloer: 'bordes-gemeente',
  });
  // De voorkant: mozaïek naast de boog, wit erboven.
  wandMetBoog(plaats.vlak('accentwand'), WEST_V, [0, MOZAIEK_Y], LIP_M);
  const wit = new Oppervlak();
  wandMetBoog(wit, WEST_V, [MOZAIEK_Y, WIT_Y], LIP_M);
  plaats.lak(verf(wit.bouw(), PLEISTER));
  const [draai, gewoon] = GEMEENTEDEUREN;
  bouwDraaideur(plaats, draai!, deurwerk);
  zetGewoneDeur(plaats, gewoon!, maakDeurmaat(gewoon!), deurwerk, false);
}
