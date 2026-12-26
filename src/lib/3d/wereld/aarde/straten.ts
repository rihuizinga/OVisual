import type { Coordinaat } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import type { Buitenspullen } from '../../omgeving/spullen';
import { maakBuitengrond, splitsKaart, splitsSpullen } from '../../omgeving/straat';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Plaats, Zitplek } from '../typen';
import type { Stationsplek } from './aarde';
import type { Grondlaag } from './grondlaag';
import { maakVerrelegger } from './verrelegger';

type Buitengrond = ReturnType<typeof maakBuitengrond>;

/** Legt echte straten over de luchtfoto van een station, ook als je later terugkomt. Ze verdwijnen samen met hun grond. */
export function maakStratenlegger(vraagBeeld: () => void) {
  let kaart: Grond | null = null;
  let ik: Punt = [0, 0];
  let spullen: { plekken: Buitenspullen; bijHindernissen: (hindernissen: Hindernis[]) => void } | null = null;
  let lampen = 0;
  const liggend = new WeakMap<Grondlaag, Buitengrond>();
  const verre = maakVerrelegger(vraagBeeld);

  /** Zet alles op straat. De plekken in de weg zijn elke keer dezelfde, dus die melden we maar één keer. */
  function zetSpullen(straat: Buitengrond, midden: Coordinaat) {
    straat.spullen.zetLampen(lampen);
    if (!spullen) return;
    const { bij, verderop } = splitsSpullen(spullen.plekken, midden);
    verre.zetSpullen(verderop, spullen.bijHindernissen);
    const hindernissen = straat.spullen.zet(bij);
    if (hindernissen.length === 0) return;
    spullen.bijHindernissen(hindernissen);
    spullen.bijHindernissen = () => {};
  }

  function leg(grond: Grondlaag, { gaten, vervangt }: Stationsplek) {
    const { dichtbij, midden, groep } = grond;
    if (!kaart || !dichtbij || liggend.has(grond)) return;
    const { bij: stukken, verderop } = splitsKaart([...kaart.wegdelen, ...kaart.terrein], midden);
    const openingen = [...gaten, ...vervangt];
    // Niet wachten op de luchtfoto: de straat ligt er meteen en krijgt later de tint van de foto.
    const straat = maakBuitengrond({
      grond: dichtbij, midden, openingen, vraagBeeld, begin: ik, kaart: stukken, fotoKlaar: dichtbij.fotoKlaar,
    });
    groep.add(straat.groep);
    grond.bijOpruimen(straat.opruimen);
    liggend.set(grond, straat);
    verre.leg(grond, verderop);
    zetSpullen(straat, midden);
  }

  return {
    zetKaart: (nieuw: Grond) => void (kaart = nieuw),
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
      verre.volg(grond, plek, camera);
    },
    /** Mag later komen dan de straat zelf. */
    zetSpullen(grond: Grondlaag, plekken: Buitenspullen, bijHindernissen: (hindernissen: Hindernis[]) => void) {
      spullen = { plekken, bijHindernissen };
      const straat = liggend.get(grond);
      if (straat) zetSpullen(straat, grond.midden);
    },
    /** Plaatsen op de straatbanken vlak bij jou, ook in het centrum. */
    zitplekken: (grond: Grondlaag, ik: Plaats): Zitplek[] =>
      [...(liggend.get(grond)?.spullen.zitplekken(ik) ?? []), ...verre.zitplekken(grond, ik)],
    zetLampen(grond: Grondlaag, sterkte: number) {
      lampen = sterkte;
      liggend.get(grond)?.spullen.zetLampen(sterkte);
      verre.zetLampen(grond, sterkte);
    },
  };
}
