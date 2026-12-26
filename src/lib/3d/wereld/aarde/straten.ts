import type { Coordinaat } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import { maakBuitengrond } from '../../omgeving/straat';
import type { Punt } from '../../spoor/spoorpad';
import type { Stationsplek } from './aarde';
import type { Grondlaag } from './grondlaag';

type Buitengrond = ReturnType<typeof maakBuitengrond>;

/** Legt echte straten over de luchtfoto van een station, ook als je later terugkomt. Ze verdwijnen samen met hun grond. */
export function maakStratenlegger(vraagBeeld: () => void) {
  let kaart: Grond | null = null;
  let ik: Punt = [0, 0];
  const liggend = new WeakMap<Grondlaag, Buitengrond>();

  function leg(grond: Grondlaag, { gaten, vervangt }: Stationsplek) {
    const { dichtbij, midden, groep } = grond;
    if (!kaart || !dichtbij || liggend.has(grond)) return;
    const stukken = [...kaart.wegdelen, ...kaart.terrein];
    const openingen = [...gaten, ...vervangt];
    // Niet wachten op de luchtfoto: de straat ligt er meteen en krijgt later de tint van de foto.
    const straat = maakBuitengrond({
      grond: dichtbij, midden, openingen, vraagBeeld, begin: ik, kaart: stukken, fotoKlaar: dichtbij.fotoKlaar,
    });
    groep.add(straat.groep);
    grond.bijOpruimen(straat.opruimen);
    liggend.set(grond, straat);
  }

  return {
    zetKaart: (nieuw: Grond) => void (kaart = nieuw),
    leg,
    /** Legt ze meteen mee als deze laag bij een station hoort. */
    metStraten<L extends { grond: Grondlaag }>(laag: L, plek: Coordinaat | Stationsplek): L {
      if ('midden' in plek) leg(laag.grond, plek);
      return laag;
    },
    volg(grond: Grondlaag, plek: Punt) {
      ik = plek;
      liggend.get(grond)?.volg(plek);
    },
  };
}
