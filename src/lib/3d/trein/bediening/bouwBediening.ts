import type { Vloervlak } from '../plan/typen';
import type { Spoorbocht } from '../vorm/spoorbocht';
import { binnenmateriaal, maakDeel, type Buiging } from '../vorm/materialen';
import type { Plaats } from '../../wereld/typen';
import { maakBediening, type Aanwezige } from './bediening';
import type { Deurvrijgave } from './bijCoupe';
import type { Cabine } from './cabine';
import type { Coupeplekken } from './coupe';
import { coupedelen } from './coupedelen';
import { maakEtikettenblad } from './etiketten';
import { maakOnderdelen } from './onderdelen';
import { bouwWater } from './water';
import { toiletdelen } from './toiletdelen';

interface Opzet {
  naam: string;
  bocht: Spoorbocht;
  buiging: Buiging;
  cabines: Cabine[];
  coupe: Coupeplekken;
  vloeren: readonly Vloervlak[];
  deuren: Deurvrijgave;
}

/** Alle bewegende spullen in de trein, getekend in één keer, met wat ze doen. */
export function bouwBediening({ naam, bocht, buiging, cabines, coupe, vloeren, deuren }: Opzet) {
  const bediening = maakBediening({
    naam, cabines, coupe, vloeren, deuren, naarTrein: (plek) => bocht.naarTrein(plek),
    om: { plek: (plek) => bocht.naarWereld(plek), hoek: (langs, kijk) => bocht.hoek(langs, kijk) },
  });
  const naamVan = (nummer: number) => `${naam}-toilet-${nummer}`;
  const delen = [
    ...cabines.flatMap((cabine, i) => toiletdelen(cabine, (deel) => `${naamVan(i)}-${deel}`)),
    ...coupedelen(coupe, naam),
  ];
  const onderdelen = maakOnderdelen(delen, bediening.standen, bocht.lengte);
  const verf = binnenmateriaal(0.45);
  verf.map = maakEtikettenblad();
  const water = bouwWater(cabines, naamVan, bediening.standen, buiging);
  const beeld = maakDeel(onderdelen.vorm, verf, buiging, { eigenKleur: true, aard: true });
  return {
    ...bediening, beeld, water: water.beeld,
    stap(sec: number, ik: Plaats, mensen: readonly Aanwezige[]) {
      bediening.stap(sec, ik, mensen);
      const wijzigingen = bediening.standen.neemWijzigingen();
      onderdelen.werkBij(wijzigingen);
      water.werkBij(wijzigingen, beeld.visible);
    },
  };
}
