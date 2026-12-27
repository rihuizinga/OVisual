import type { Punt } from '../../spoor/spoorpad';
import type { Stationsplaats } from '../../wereld/plaats/stationsplaats';
import type { Plaats } from '../../wereld/typen';
import type { Geparkeerd } from '../typen';
import { maakNeergezet } from './neergezet';
import { voetVan } from './parkeer';
import { maakVloer } from './vloer';

/** Alle auto's die stilstaan, en wat er verandert als jij er een pakt of neerzet. */
export function maakParkeerplaats(station: Pick<Stationsplaats, 'navigatie'>, routes: readonly (readonly Punt[])[]) {
  const [vloer, neergezet] = [maakVloer(station), maakNeergezet(routes)];
  let autos: Geparkeerd[] = [];
  let nieuw = false;
  const zet = (lijst: Geparkeerd[]) => void ([autos, nieuw] = [lijst, true]);

  /** Een auto die de bus of tram ophoudt, gaat terug naar zijn vak als jij het niet ziet. */
  function ruimOp(ik: Plaats, inBus: boolean) {
    const terug = neergezet.terug(ik, inBus);
    if (terug.size === 0) return;
    for (const id of terug.keys()) vloer.haalWeg(id);
    zet(autos.flatMap((auto) => (terug.has(auto.id) ? terug.get(auto.id) ?? [] : [auto])));
    vloer.zet(autos);
  }

  return {
    autos: () => autos,
    /** Is er sinds de vorige keer iets veranderd? */
    isNieuw() {
      const was = nieuw;
      nieuw = false;
      return was;
    },
    rondom: neergezet.rondom,
    /** Wat jij ergens neerzette; het verkeer wacht erachter. */
    voertuigen: () => neergezet.alle().map((auto) => ({ ...voetVan(auto), hoek: auto.hoek, snelheid: 0 })),
    /** Een nieuwe lijst; in `mijn` rijd je nu. */
    vul(alle: readonly Geparkeerd[], mijn: Geparkeerd | null) {
      zet(neergezet.verwerk(alle, mijn));
      vloer.zet(autos);
    },
    pak(auto: Geparkeerd) {
      vloer.haalWeg(auto.id);
      neergezet.pak(auto);
      zet(autos.filter(({ id }) => id !== auto.id));
    },
    zetNeer(auto: Geparkeerd) {
      vloer.zetMeteen(auto);
      neergezet.zet(auto);
      zet([...autos, auto]);
    },
    ververs(ik: Plaats, inBus: boolean) {
      vloer.werk(ik);
      ruimOp(ik, inBus);
    },
    opruimen: vloer.opruimen,
  };
}
