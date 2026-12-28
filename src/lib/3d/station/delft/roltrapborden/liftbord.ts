import { BORD_PX, tekenSporendeel } from '../../../borden/tekenRoltrapbord';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos } from '../../basis/vormen';
import { BLAUW } from '../../onderdelen/verven';
import { SCHACHT } from '../../verticaal/lift';
import { maakLiften, PERRONKANTEN, TUSSEN_Y } from '../plan';

const HOOG_M = 0.5;
const BREED_M = (HOOG_M * BORD_PX.sporen) / BORD_PX.hoog;
/** Midden van het bord, vlak boven het kozijn van de liftdeur. */
const MIDDEN_Y = TUSSEN_Y + 2.62;

/** Blauw bord boven de liftdeur op de tussenverdieping: de twee sporen, een lift en een pijl omlaag. Van een foto van de eigenaar. */
export function hangLiftborden(plaats: Bouwplaats) {
  plaats.laag = 'onder';
  maakLiften().forEach(({ v, u }, i) => {
    const { kant, sporen } = PERRONKANTEN[i]!;
    const beeld = plaats.borden.beeld(`liftbord ${sporen.join()}`, BORD_PX.sporen, BORD_PX.hoog, (stift) =>
      tekenSporendeel(stift, sporen, 'rechts', 'lift'));
    const plek = v - kant * (SCHACHT[0] / 2 + 0.09);
    plaats.lak(doos([0.08, HOOG_M + 0.03, BREED_M + 0.03], [plek, MIDDEN_Y - HOOG_M / 2 - 0.015, u], BLAUW));
    plaats.borden.hang('onder', beeld, [BREED_M, HOOG_M], { x: plek - kant * 0.045, y: MIDDEN_Y, z: u, graden: kant < 0 ? 90 : 270 });
  });
}
