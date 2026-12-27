import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, stang } from '../../basis/vormen';
import { ZWART } from '../../onderdelen/verven';
import { zetNeer } from '../../verticaal/helling';
import { tekenCijfer, tekenMededeling, tekenZuil } from './beelden';
import { BEMAND, type Beurt } from './beurt';
import { AANTAL_BALIES, balieWeg, BLAD_DIK, BLAD_Y, langsBaan, NUMMERZUILEN, SCHERMEN, SCHOTTEN, vanaf } from './indeling';
import { LAKWIT, opPlek, schermOpArm, stoel } from './meubels';
import { maakOproepscherm, type Schermvlak } from './oproepscherm';
import { OPENING, plafondhoogte } from './plan';
import { ACHTER_M } from './werkplekken';

/** Een schot staat dwars op de wand en steekt aan twee kanten uit. */
const [SCHOT_HOOG, SCHOT_DIEP, SCHOT_DIK] = [1.45, 1, 0.05];

/** Graden voor een bord dat deze kant op kijkt. */
const naarGraden = ([v, u]: Punt) => (Math.atan2(v, -u) * 180) / Math.PI;

function werkblad(plaats: Bouwplaats) {
  const [van, tot, stukken] = [OPENING.van + 0.1, OPENING.tot - 0.1, 48];
  for (let i = 0; i < stukken; i++) {
    const lengte = (tot - van) / stukken;
    zetNeer(plaats, opPlek(langsBaan(van + lengte * (i + 0.5))), [doos([lengte + 0.03, BLAD_DIK, 0.95], [0, BLAD_Y, -0.05], LAKWIT)]);
  }
}

/** Witte schotten met gaatjes en een groot verlicht cijfer. Elk vlak hoort bij de balie waar het naartoe kijkt. */
function schotten(plaats: Bouwplaats) {
  SCHOTTEN.forEach((weg, i) => {
    const stand = langsBaan(weg);
    const y = BLAD_Y + BLAD_DIK;
    zetNeer(plaats, opPlek(stand), [doos([SCHOT_DIK, SCHOT_HOOG, SCHOT_DIEP], [0, y, 0], LAKWIT)]);
    // Links gezien vanuit de hal ligt het noorden, dus de volgende balie.
    for (const [nummer, kant] of [[i, -1], [i + 1, 1]] as const) {
      if (nummer < 1 || nummer > AANTAL_BALIES) continue;
      const richting = vanaf({ plek: [0, 0], voor: stand.voor }, 1, 0);
      const naar: Punt = [richting[0] * -kant, richting[1] * -kant];
      const [v, u] = [stand.plek[0] + naar[0] * (SCHOT_DIK / 2 + 0.004), stand.plek[1] + naar[1] * (SCHOT_DIK / 2 + 0.004)];
      const beeld = plaats.borden.beeld(`balie-${nummer}`, 164, 238, (stift) => tekenCijfer(stift, nummer));
      plaats.borden.hang('boven', beeld, [SCHOT_DIEP, SCHOT_HOOG], { x: v, y: y + SCHOT_HOOG / 2, z: u, graden: naarGraden(naar) });
    }
  });
}

/** Schermen aan zwarte stangen: links een mededeling, rechts vier nummers met hun balie. */
function schermen(plaats: Bouwplaats, beurt: Beurt) {
  const { borden } = plaats;
  const mededeling = borden.beeld('mededeling', 512, 300, tekenMededeling);
  const oproepen: Schermvlak[] = [];
  const [breed, hoog, y] = [1.25, 0.73, 2.75];
  for (const [v, u] of SCHERMEN) {
    for (const kant of [-1, 1]) {
      const x = v + kant * 0.68;
      plaats.lak(doos([breed + 0.04, hoog + 0.04, 0.08], [x, y - hoog / 2 - 0.02, u], ZWART));
      for (const op of [-0.4, 0.4]) plaats.lak(stang([x + op, y, u], [x + op, plafondhoogte(x + op, u) + 0.05, u], 0.016, ZWART));
      for (const graden of [0, 180]) {
        const links = graden === 180 ? kant < 0 : kant > 0;
        const stand = { x, y, z: u + (graden === 180 ? 0.045 : -0.045), graden };
        if (links) borden.hang('boven', mededeling, [breed, hoog], stand);
        else oproepen.push({ ...stand, zuid: graden === 180 });
      }
    }
  }
  plaats.los(maakOproepscherm(beurt, [breed, hoog], oproepen));
}

export function bouwBalies(plaats: Bouwplaats, beurt: Beurt) {
  werkblad(plaats);
  schotten(plaats);
  for (let nummer = 1; nummer <= AANTAL_BALIES; nummer++) {
    zetNeer(plaats, opPlek(langsBaan(balieWeg(nummer))), schermOpArm(0.5, BLAD_Y + BLAD_DIK, -0.3, 160));
  }
  // Waar iemand werkt, staan een stoel en een toetsenbord.
  for (const nummer of BEMAND) {
    const stand = langsBaan(balieWeg(nummer));
    zetNeer(plaats, opPlek({ ...stand, plek: vanaf(stand, 0, -ACHTER_M) }), stoel());
    zetNeer(plaats, opPlek(stand), [doos([0.42, 0.018, 0.14], [0, BLAD_Y + BLAD_DIK, -0.31], ZWART)]);
  }
  schermen(plaats, beurt);
  const zuil = plaats.borden.beeld('nummerzuil', 200, 280, tekenZuil);
  for (const { plek: [v, u], voor } of NUMMERZUILEN) {
    plaats.borden.hang('boven', zuil, [0.4, 0.56], { x: v + 0.05, y: 1.31, z: u, graden: naarGraden(voor) });
  }
}
