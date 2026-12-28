import { bouwKelder, maakToeval, type GeplaatsteStalling } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { zetStalling } from '../../fietsen/zetStalling';
import { maakAntoniborden } from './borden';
import { ANTONI_Y, DEUR, ENTREE_HOOG, HAL, HAL_HOOG, LOGE, maakHalplan, naarHal, NULPUNT, VOET } from './plan';
import { bouwTrap, TRAPVLAK, TRAPVLOER } from './trap';

/** Een schatting; op een foto uit 2021 waren er 2184 van de 2400 plekken vrij, maar toen was hij net open. */
const BEZETTING = 0.55;
/** Vanaf hier zie je door de ingang naar binnen; verder weg niet. */
const INKIJK = 2;

const naarStation = ([x, z]: Punt): Punt => [z + NULPUNT.v, NULPUNT.u - x];

/** Sta je in de hal van stalling 3? Dan zie je de grote stalling niet. */
export const inAntoni = (v: number, u: number) => ligtIn(naarHal([v, u]), HAL);

/** Stalling 3 met zijn trap, in de zijwand van de westelijke tunnel. */
export function bouwAntoni(plaats: Bouwplaats): GeplaatsteStalling {
  const stalling = bouwKelder({
    ...maakHalplan(), borden: maakAntoniborden(), erbij: bouwTrap,
    vloeren: [TRAPVLOER, { id: 'stallingantoni', soort: 'hal', vlak: HAL, hoogte: () => 0 }],
  }, { bezetting: BEZETTING, toeval: maakToeval(2400) });
  // De ruiten van de loge.
  const glas = plaats.vlak('glas');
  glas.wand([VOET[0], LOGE[1]!].map(naarStation), ANTONI_Y + 1.05, ANTONI_Y + HAL_HOOG);
  glas.wand([LOGE.at(-1)!, VOET[0]].map(naarStation), ANTONI_Y + 1.35, ANTONI_Y + ENTREE_HOOG);
  const deur = naarStation(DEUR[0]);
  return zetStalling(plaats, stalling, {
    ...NULPUNT, y: ANTONI_Y,
    ver: (v, u) => (inAntoni(v, u) || ligtIn(naarHal([v, u]), TRAPVLAK) ? 0 : Math.hypot(v - deur[0], u - deur[1]) * INKIJK),
  });
}
