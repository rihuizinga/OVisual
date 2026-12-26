import type { Coordinaat } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import type { Buitenspullen } from '../../omgeving/spullen';
import { maakBuitengrond } from '../../omgeving/straat';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Plaats } from '../typen';
import type { Stationsplek } from './aarde';
import type { Grondlaag } from './grondlaag';

type Buitengrond = ReturnType<typeof maakBuitengrond>;

/** Legt echte straten over de luchtfoto van een station, ook als je later terugkomt. Ze verdwijnen samen met hun grond. */
export function maakStratenlegger(vraagBeeld: () => void) {
  /** De straten en spullen horen bij één station; een ander station begint zonder. */
  let kaart: { grond: Grond; midden: Coordinaat } | null = null;
  let ik: Punt = [0, 0];
  let spullen: { plekken: Buitenspullen; bijHindernissen: (hindernissen: Hindernis[]) => void; midden: Coordinaat } | null = null;
  let lampen = 0;
  const liggend = new WeakMap<Grondlaag, Buitengrond>();

  /** Zet alles op straat. De plekken in de weg zijn elke keer dezelfde, dus die melden we maar één keer. */
  function zetSpullen(straat: Buitengrond, midden: Coordinaat) {
    straat.spullen.zetLampen(lampen);
    if (spullen?.midden !== midden) return;
    const hindernissen = straat.spullen.zet(spullen.plekken);
    if (hindernissen.length === 0) return;
    spullen.bijHindernissen(hindernissen);
    spullen.bijHindernissen = () => {};
  }

  function leg(grond: Grondlaag, { gaten, vervangt }: Stationsplek) {
    const { dichtbij, midden, groep } = grond;
    if (kaart?.midden !== midden || !dichtbij || liggend.has(grond)) return;
    const stukken = [...kaart.grond.wegdelen, ...kaart.grond.terrein];
    const openingen = [...gaten, ...vervangt];
    // Niet wachten op de luchtfoto: de straat ligt er meteen en krijgt later de tint van de foto.
    const straat = maakBuitengrond({
      grond: dichtbij, midden, openingen, vraagBeeld, begin: ik, kaart: stukken, fotoKlaar: dichtbij.fotoKlaar,
    });
    groep.add(straat.groep);
    grond.bijOpruimen(straat.opruimen);
    liggend.set(grond, straat);
    zetSpullen(straat, midden);
  }

  return {
    zetKaart: (nieuw: Grond, midden: Coordinaat) => void (kaart = { grond: nieuw, midden }),
    leg,
    /** Legt ze meteen mee als deze laag bij een station hoort. */
    metStraten<L extends { grond: Grondlaag }>(laag: L, plek: Coordinaat | Stationsplek): L {
      if ('midden' in plek) leg(laag.grond, plek);
      return laag;
    },
    volg(grond: Grondlaag, plek: Punt, camera: Plaats) {
      ik = plek;
      const straat = liggend.get(grond);
      straat?.volg(plek);
      straat?.spullen.ververs(camera);
    },
    /** Mag later komen dan de straat zelf. */
    zetSpullen(
      grond: Grondlaag, plekken: Buitenspullen, bijHindernissen: (hindernissen: Hindernis[]) => void, midden: Coordinaat,
    ) {
      spullen = { plekken, bijHindernissen, midden };
      const straat = liggend.get(grond);
      if (straat) zetSpullen(straat, grond.midden);
    },
    zetLampen(grond: Grondlaag, sterkte: number) {
      lampen = sterkte;
      liggend.get(grond)?.spullen.zetLampen(sterkte);
    },
  };
}
