import { bouwKelder, maakRijborden, maakToeval, type Bord, type GeplaatsteStalling } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Vloer } from '../../../wereld/typen';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { zetStalling } from '../../fietsen/zetStalling';
import { bouwInrichting } from './inrichting';
import {
  DEUR_X, DREMPEL_M, HAL, HAL_HOOG, KANTOOR, KANTOOR_GLAS_M, maakHalplan, naarHal, naarStation, NOORD_Z, NULPUNT, padHoogte, RIJPLEKKEN,
  TRAP, TRAPVLAK, TUIN_Y,
} from './plan';
import { bouwTuintrap, TUINTRAP } from './tuintrap';

/** Geschat: op een foto van een bezoeker staan de rekken bijna vol. */
const BEZETTING = 0.75;
/** Hoeveel sneller hij uit beeld verdwijnt als je buiten staat: door de deur en langs de trap zie je maar een stukje. */
const [BIJ_DEUR, BIJ_TRAP] = [2, 3];
/** Boven aan de trap kijk je nog naar beneden. */
const HOOGTEZICHT_M = 3.4;

/** Naar het zuiden, de trap af. */
const UIT_TRAP = 180 + NULPUNT.graden;
const [OOST, WEST] = DEUR_X;
const DEURVLAK: Punt[] = [[OOST, 0.55], [WEST, 0.55], [WEST, -DREMPEL_M], [OOST, -DREMPEL_M]];
const DREMPEL: Vloer = {
  id: 'stallingtuin-drempel', soort: 'gang', vlak: DEURVLAK,
  hoogte: (x, z) => Math.max(0, padHoogte(x)) * Math.min(1, Math.max(0, 1 + z / DREMPEL_M)),
};

export const inTuinstalling = (v: number, u: number) => {
  const plek = naarHal([v, u]);
  return ligtIn(plek, HAL) || ligtIn(plek, TRAPVLAK);
};

const [NAAM_X, BORD_Z] = [DEUR_X[1] - 1.1, -0.42];
const bord = (x: number, y: number): Bord['plek'] => [x, y, BORD_Z];

/** Stalling 2, onder de tuin achter het oude station. */
export function bouwTuinstalling(plaats: Bouwplaats): GeplaatsteStalling {
  const stalling = bouwKelder({
    ...maakHalplan(),
    stijl: { vloer: 'betonplaat', plafond: 'houtwol', zuil: 'wit', greep: 'rood' },
    borden: maakRijborden({
      rijen: RIJPLEKKEN, hoog: HAL_HOOG, naam: 'Stalling 2', kop: 'Stalling 2',
      bijDeur: { naam: bord(NAAM_X, 2.05), uitleg: bord(NAAM_X, 1.3), draai: 180 },
    }),
    erbij: (b) => [...bouwInrichting(b), ...bouwTuintrap(b)],
    vloeren: [DREMPEL, TUINTRAP, { id: 'stallingtuin', soort: 'hal', vlak: HAL, hoogte: () => 0 }],
  }, { bezetting: BEZETTING, toeval: maakToeval(2700) });
  plaats.vlak('groenglas').wand([...KANTOOR, KANTOOR[0]!].map(naarStation), TUIN_Y + KANTOOR_GLAS_M, TUIN_Y + HAL_HOOG);
  const ver = (van: Punt, v: number, u: number) => Math.hypot(v - van[0], u - van[1]);
  const [deur, trap] = [naarStation([(OOST + WEST) / 2, 0]), naarStation([TRAP.x, NOORD_Z - TRAP.lengte])];
  for (const [eind, z, y] of [['boven', NOORD_Z - TRAP.lengte - 0.9, 0], ['onder', NOORD_Z + 0.9, TUIN_Y]] as const) {
    const [v, u] = naarStation([TRAP.x, z]);
    const graden = eind === 'boven' ? UIT_TRAP : UIT_TRAP + 180;
    const vloer = eind === 'boven' ? TUINTRAP.id : 'stallingtuin';
    plaats.plek({ id: `${TUINTRAP.id}-${eind}`, soort: 'stalling', eind, v, u, y, graden, vloer });
  }
  return zetStalling(plaats, stalling, {
    ...NULPUNT, y: TUIN_Y, hoogtezicht: HOOGTEZICHT_M,
    ver: (v, u) => (inTuinstalling(v, u) ? 0 : Math.min(ver(deur, v, u) * BIJ_DEUR, ver(trap, v, u) * BIJ_TRAP)),
  });
}
