import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos } from '../../basis/vormen';
import { DONKERSTAAL } from '../../onderdelen/verven';
import { bijGevel, DEUR_HOOG, DEUREN, ZIJGANGEN } from '../ingang/deuren';
import { openingHalf } from '../ingang/draaideur/maten';
import { maakDeurmaat } from '../ingang/maat';
import { NOORDHAL, WAND_HOOG, ZIJ_HALF } from './plan';

/** Om de zoveel meter een smalle stijl in het glas. */
const STIJL_M = 1.2;
const { west, oost, noord } = NOORDHAL;

/** De glazen gevel naast, tussen en boven de deuren: je kijkt er van buiten door naar binnen. */
export function bouwKopwand(plaats: Bouwplaats, id: 'noord' | 'zij-1' | 'zij-2') {
  const deuren = DEUREN.filter((deur) => deur.id.startsWith(id));
  const { uit } = deuren[0]!;
  const { op } = maakDeurmaat({ v: 0, u: 0, uit });
  const midden: Punt = id === 'noord' ? [(west + oost) / 2, noord] : bijGevel(ZIJGANGEN[id === 'zij-1' ? 0 : 1]);
  const breed = id === 'noord' ? (oost - west) / 2 : ZIJ_HALF;
  const [rv, ru] = op(1, 0);
  const naar = (opzij: number, uitwaarts: number): Punt => {
    const [dv, du] = op(opzij, uitwaarts);
    return [midden[0] + dv, midden[1] + du];
  };
  const openingen = deuren.map((deur) => [(deur.v - midden[0]) * rv + (deur.u - midden[1]) * ru, openingHalf(deur)] as const)
    .toSorted(([a], [b]) => a - b);
  const glas = plaats.vlak('glas');
  const stijl = (opzij: number, onder: number) => {
    const [v, u] = naar(opzij, -0.04);
    plaats.lak(doos([0.05, WAND_HOOG - onder, 0.12], [v, (WAND_HOOG + onder) / 2, u], DONKERSTAAL, { draai: [0, 180 - uit, 0] }));
  };
  let vanaf = -breed;
  for (const [hart, half] of [...openingen, [breed, 0] as const]) {
    const tot = hart - half;
    if (tot - vanaf > 0.05) {
      glas.wand([naar(vanaf, -0.06), naar(tot, -0.06)], 0, DEUR_HOOG, { onder: 1 });
      plaats.hindernis([naar(vanaf, 0.1), naar(tot, 0.1), naar(tot, -0.1), naar(vanaf, -0.1)], 0, WAND_HOOG, true);
      const vakken = Math.max(1, Math.round((tot - vanaf) / STIJL_M));
      for (let i = 0; i <= vakken; i++) stijl(vanaf + ((tot - vanaf) * i) / vakken, 0);
    }
    vanaf = hart + half;
  }
  glas.wand([naar(-breed, -0.06), naar(breed, -0.06)], DEUR_HOOG, WAND_HOOG, { onder: 1 });
  const [v, u] = naar(0, -0.04);
  plaats.lak(doos([breed * 2, 0.08, 0.12], [v, DEUR_HOOG + 0.04, u], DONKERSTAAL, { draai: [0, 180 - uit, 0] }));
}
