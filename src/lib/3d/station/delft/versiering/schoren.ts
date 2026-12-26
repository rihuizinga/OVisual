import type { Bouwplaats } from '../../basis/bouwplaats';
import { buis, stang } from '../../basis/vormen';
import { ZWART } from '../../onderdelen/verven';
import { SCHACHT_V, TUSSEN_Y, VLOERDIK_Y } from '../plan';

/** Vlak langs de wand, zodat je er nooit tegenaan loopt. */
const LANGS_V = SCHACHT_V - 0.16;
const VOETEN_U = [-1.6, 2.4, 6.4, 10.4];

/** Zwarte stalen schoren langs de wanden van de tussenverdieping. Dat ze er zijn komt van een foto; plek en aantal zijn geschat. */
export function zetSchoren(plaats: Bouwplaats) {
  plaats.laag = 'onder';
  for (const kant of [-1, 1]) {
    const v = kant * LANGS_V;
    for (const [i, u] of VOETEN_U.entries()) {
      plaats.lak(buis(0.07, VLOERDIK_Y - TUSSEN_Y, [v, TUSSEN_Y, u], ZWART, 6));
      const volgende = VOETEN_U[i + 1];
      if (volgende) plaats.lak(stang([v, TUSSEN_Y + 0.1, u], [v, VLOERDIK_Y - 0.1, volgende], 0.05, ZWART, 5));
    }
  }
}
