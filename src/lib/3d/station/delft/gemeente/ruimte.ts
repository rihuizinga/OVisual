import type { Texture } from 'three';
import type { Werk } from '../../../navigatie/werk';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { buis, doos, stang, type Verf } from '../../basis/vormen';
import { STAAL } from '../../onderdelen/verven';
import { schuin, zetNeer, meet, type Loop } from '../../verticaal/helling';
import { trapLoop, trapVormen } from '../../verticaal/trap';
import { hangLampen } from '../zuilen/lampen';
import { bouwZuilen } from '../zuilen/zuilen';
import { bouwBalies } from './balies';
import type { Beurt } from './beurt';
import { zetMeubels } from './meubels';
import { bouwPlafond } from './plafond';
import {
  BORDES, HELLING, hellingHoogte, kelkstraal, MOZAIEK_HOOG, OMTREK,
  openPlafond, plafondhoogte, SCHERVEN, TRAP, ZUIL_R, ZUILEN,
} from './plan';
import { bouwWanden } from './wanden';

/** Naast de treden is de trap donker, net als de vloer. */
const STEEN: Verf = { kleur: '#3b3f44', ruw: 0.5 };
const LAMP_M = 2.3;

/** Schuin pad naast de trap, met aan twee kanten een leuning. */
function legHelling(plaats: Bouwplaats) {
  const { van, tot, noord, zuid } = HELLING;
  plaats.vlak('hal').vierhoek(
    [[van, BORDES + 0.02, noord], [van, BORDES + 0.02, zuid], [tot, 0.03, zuid], [tot, 0.03, noord]],
    [[van, noord], [van, zuid], [tot, zuid], [tot, noord]],
  );
  const lengte = van - tot;
  const loop: Loop = [[0, BORDES], [lengte, 0]];
  const { matrix } = meet({ boven: [van, zuid], onder: [tot, zuid], breed: 0.1 });
  const palen = Array.from({ length: 13 }, (_, i) => {
    const weg = (lengte * i) / 12;
    return doos([0.04, 0.95, 0.04], [0, hellingHoogte(van - weg), weg], STAAL);
  });
  const handen = [0.95, 0.6].map((hoog) => stang([0, BORDES + hoog, 0], [0, hoog, lengte], 0.022, STAAL, 8));
  const wang = Array.from({ length: 12 }, (_, i) => {
    const [a, b] = [(lengte * i) / 12, (lengte * (i + 1)) / 12];
    return doos([0.12, Math.max(0.05, hellingHoogte(van - (a + b) / 2)), b - a], [0, 0, (a + b) / 2], STEEN);
  });
  zetNeer(plaats, matrix, [...palen, ...handen, ...wang, ...schuin(loop, 0, 0.14, 0.12, 0.04, STEEN)]);
  // De leuning aan de wand.
  plaats.lak(stang([van, BORDES + 0.95, noord + 0.09], [tot, 0.95, noord + 0.09], 0.022, STAAL, 8));
}

/** Dicht muurtje onder het bordes, naast de trap. */
function legKopkant(plaats: Bouwplaats) {
  const [links, rechts] = [TRAP.boven[1] - TRAP.breed / 2, TRAP.boven[1] + TRAP.breed / 2];
  for (const [a, b] of [[HELLING.zuid, links], [rechts, -4.8]] as const) {
    if (b - a > 0.02) plaats.lak(doos([0.12, BORDES + 0.02, b - a], [HELLING.van, 0, (a + b) / 2], STEEN));
  }
}

function lampen(): Punt[] {
  const plekken: Punt[] = [];
  for (let rij = 0, u = -64.5; u < 3; rij++, u += LAMP_M) {
    for (let v = -53 + (rij % 2) * (LAMP_M / 2); v < -26; v += LAMP_M) {
      const vrij = ZUILEN.every(([zv, zu]) => Math.hypot(v - zv, u - zu) > 2.9);
      if (vrij && openPlafond(v, u) < -0.3 && ligtIn([v, u], OMTREK)) plekken.push([v, u]);
    }
  }
  return plekken;
}

/** De hele hal: vloer, trap, helling, wanden, zuilen, plafond, meubels en lampen. */
export function* bouwRuimte(plaats: Bouwplaats, kaart: Texture | undefined, beurt: Beurt): Werk<void> {
  plaats.laag = 'boven';
  plaats.vlak('hal').vlak(OMTREK, 0.025);
  zetNeer(plaats, meet(TRAP).matrix, trapVormen(trapLoop(TRAP, TRAP.boven[0] - TRAP.onder[0]), TRAP.breed, TRAP));
  legHelling(plaats);
  legKopkant(plaats);
  yield;
  bouwWanden(plaats);
  yield;
  yield* bouwPlafond(plaats, kaart);
  bouwZuilen(plaats, ZUILEN, plafondhoogte, MOZAIEK_HOOG + 0.05, {
    schijf: false, straal: ZUIL_R, kraag: kelkstraal, scherf: SCHERVEN, warm: true,
  });
  // Bij de ontvangst hangt er tussen de latten een grote witte schijf om de zuil.
  const [v, u] = ZUILEN[0]!;
  plaats.lak(buis(kelkstraal(0) + 0.05, 0.1, [v, plafondhoogte(v, u) - 0.02, u], { kleur: '#ffffff', ruw: 0.6 }, 40));
  yield;
  const inHal = (plek: Punt) => ligtIn(plek, OMTREK) && plek[0] < TRAP.onder[0] && plek[1] < HELLING.zuid === plek[0] < HELLING.tot;
  zetMeubels(plaats);
  yield;
  bouwBalies(plaats, beurt);
  yield;
  hangLampen(plaats, lampen(), ZUILEN, (v, u) => plafondhoogte(v, u) - 0.05, inHal);
}
