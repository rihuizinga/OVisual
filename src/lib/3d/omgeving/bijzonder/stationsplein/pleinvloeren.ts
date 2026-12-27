import type { Coordinaat } from '@/services/ov/types';
import type { Grond } from '../../../../wegen/grond';
import type { Punt } from '../../../spoor/spoorpad';
import { metOphoging } from '../../../navigatie/vloeren/straatvloeren';
import type { Vloer } from '../../../wereld/typen';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { maakOpgangen, opgangdrempels, opgangvloeren } from '../oudstation/opgang';
import { tuinligging } from '../oudstation/ligging';
import { kiesTuin } from '../oudstation/tuin';
import { kiesKades } from './kade';
import { kiesPlein, naarHoek } from './kies';

/** Zo ver steekt de drempel boven aan de trap de stoep in. */
const DREMPEL_M = 1.4;

export interface Pleinvloeren {
  /** Hier hoort de gewone stoep weg. */
  openingen: Punt[][];
  vloeren: Vloer[];
}

/** Waar je loopt op de treden aan het water en in de tuin, in meters boven de straat. Null als dit plein hier niet is. */
export function pleinvloeren({ wegdelen, terrein }: Grond, midden: Coordinaat, ligging = tuinligging(midden)): Pleinvloeren | null {
  const delen = leesKaart([...wegdelen, ...terrein], midden);
  if (!kiesPlein(delen, midden)) return null;
  const vlak = (id: string, [buiten, ...gaten]: Punt[][], y: number): Vloer =>
    ({ id, soort: 'straat', laag: 'steen', vlak: buiten!, gaten, hoogte: () => y });
  const { kades } = kiesKades(delen, naarHoek(midden));
  const treden = kades.flatMap((kade, nummer) => kade.treden.map(({ ringen, y }, i) => vlak(`kade-${nummer}-${i}`, ringen, y)));
  // Tussen de stoep en de bovenste trede ligt op de kaart een brede stoeprand, en die is geen loopvloer.
  const drempels = kades.map(({ naar, begin, waterkant }, nummer) => vlak(`kade-${nummer}-boven`, [
    ([[-DREMPEL_M, -2.6], [0, -2.6], [0, -0.1], [-DREMPEL_M, -0.1]] as const).map(([l, d]) => naar(begin + l, waterkant + d)),
  ], 0));
  const tuin = kiesTuin(delen, midden);
  const paden = tuin ? [...tuin.grind, ...tuin.natuursteen].map(({ ringen }, i) => vlak(`tuinpad-${i}`, ringen, ligging.hoog)) : [];
  const opgangen = tuin ? maakOpgangen(tuin, ligging) : [];
  const inTuin = [...paden, ...opgangvloeren(opgangen), ...opgangdrempels(opgangen, ligging)]
    .map(metOphoging((x, z) => -ligging.straat(x, z)));
  const vloeren = [...treden, ...drempels, ...inTuin];
  return { openingen: vloeren.map(({ vlak: rand }) => [...rand]), vloeren };
}
