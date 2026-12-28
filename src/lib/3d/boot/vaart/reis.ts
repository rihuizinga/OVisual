import type { Stand } from '../../wereld/typen';
import type { Route, Vaarplek } from './route';
import { maakVerteller, type Vaarzin, type Verhaal } from './verteller';

/** De gids heet je eerst welkom; dan gooit de schipper los. */
export const WACHT_S = 8;

export interface Rondvaartteksten {
  welkom: readonly string[];
  verhalen: readonly Verhaal[];
  afscheid: readonly string[];
}

/** Ligt aan de steiger, wacht tot iedereen zit, vaart, of is terug van een rondje. */
type Fase = 'ligt' | 'wacht' | 'vaart' | 'terug';

/** Het verloop van één rondje: vertrekken, varen, vertellen en weer aanleggen. Weet niets van beeld. */
export function maakReis(route: Route) {
  const [ligplaats, verteller] = [route.plek(0), maakVerteller()];
  let verhaal: Rondvaartteksten | null = null;
  let [fase, tijd]: [Fase, number] = ['ligt', 0];
  let plek: Vaarplek = ligplaats;

  const vertel = () => verteller.begin(verhaal?.welkom ?? [], verhaal?.verhalen);
  return {
    ligplaats: ligplaats as Stand,
    plek: () => plek,
    vaart: () => fase === 'vaart',
    ligtStil: () => fase === 'ligt',
    isTerug: () => fase === 'terug',
    praat: verteller.praat,
    roep: verteller.roep,
    zin: (): Vaarzin | null => verteller.nu(),
    begin() {
      [fase, tijd, plek] = ['wacht', 0, ligplaats];
      vertel();
    },
    /** De teksten komen pas als je instapt. Vaar je dan al, dan sla je over wat voorbij is. */
    zetVerhaal(nieuw: Rondvaartteksten) {
      verhaal = nieuw;
      if (fase === 'wacht') vertel();
      else if (fase === 'vaart') verteller.begin([], nieuw.verhalen.filter(({ langs }) => langs > plek.langs));
    },
    stop() {
      [fase, tijd, plek] = ['ligt', 0, ligplaats];
      verteller.stil();
    },
    ververs(sec: number) {
      if (fase === 'ligt') return;
      tijd += sec;
      if (fase === 'wacht' && tijd >= WACHT_S) [fase, tijd] = ['vaart', 0];
      if (fase === 'vaart') plek = route.plek(tijd);
      if (fase === 'vaart' && tijd >= route.duur) {
        [fase, plek] = ['terug', ligplaats];
        verteller.begin(verhaal?.afscheid ?? []);
      }
      verteller.ververs(sec, fase === 'vaart' ? plek.langs : 0);
    },
  };
}
