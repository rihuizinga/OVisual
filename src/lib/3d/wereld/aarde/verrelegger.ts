import type { Buitenspullen } from '../../omgeving/spullen';
import { maakVerderop, type Aanbouw, type Kaartstuk } from '../../omgeving/straat';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Plaats } from '../typen';
import { HORIZON_M, WIJD_M, type Grondlaag } from './grondlaag';

/** Legt het oude centrum, en wat er nog meer voorbij de kaart van een station ligt, over de wijde luchtfoto. */
export function maakVerrelegger(vraagBeeld: () => void) {
  let spullen: Buitenspullen | null = null;
  let meld: (hindernissen: Hindernis[]) => void = () => {};
  let lampen = 0;
  const liggend = new WeakMap<Grondlaag, ReturnType<typeof maakVerderop>>();
  return {
    leg(grond: Grondlaag, stukken: readonly Kaartstuk[]) {
      if (stukken.length === 0 || liggend.has(grond)) return;
      const straat = maakVerderop({
        midden: grond.midden, stukken, grond: grond.wijd, straal: WIJD_M, vraagBeeld,
        buiten: { grond: grond.horizon, straal: HORIZON_M },
        spullen: () => spullen,
        // De plekken zijn elke keer dezelfde, dus die melden we maar één keer.
        bijHindernissen(hindernissen) {
          meld(hindernissen);
          meld = () => {};
        },
      });
      straat.zetLampen(lampen);
      grond.groep.add(straat.groep);
      grond.bijOpruimen(straat.opruimen);
      liggend.set(grond, straat);
    },
    /** Mag later komen dan de straat. `bijHindernissen` hoort pas waar je omheen moet als je in de buurt komt. */
    zetSpullen: (nieuw: Buitenspullen | null, bijHindernissen: (hindernissen: Hindernis[]) => void) =>
      void ([spullen, meld] = [nieuw, bijHindernissen]),
    /** Legt er een stuk stad bij, of haalt het met null weer weg. Geeft terug of er hier een stad ligt. */
    breidUit(grond: Grondlaag, erbij: Aanbouw | null): boolean {
      liggend.get(grond)?.breidUit(erbij);
      return liggend.has(grond);
    },
    volg: (grond: Grondlaag, plek: Punt, camera: Plaats) => liggend.get(grond)?.volg(plek, camera),
    zitplekken: (grond: Grondlaag, ik: Plaats) => liggend.get(grond)?.zitplekken(ik) ?? [],
    straat: (grond: Grondlaag) => liggend.get(grond),
    zetLampen(grond: Grondlaag, sterkte: number) {
      lampen = sterkte;
      liggend.get(grond)?.zetLampen(sterkte);
    },
  };
}
