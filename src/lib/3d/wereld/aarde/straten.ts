import type { Coordinaat } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import type { Buitenspullen } from '../../omgeving/spullen';
import { maakBuitengrond } from '../../omgeving/straat';
import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Plaats } from '../typen';
import type { Stationsplek } from './aarde';
import type { Grondlaag } from './grondlaag';

/** Komt de luchtfoto niet, dan toch straten, alleen zonder hun eigen tint. */
const WACHT_OP_FOTO_MS = 12_000;

type Buitengrond = ReturnType<typeof maakBuitengrond>;

/** Legt echte straten over de luchtfoto van een station, ook als je later terugkomt. Ze verdwijnen samen met hun grond. */
export function maakStratenlegger(vraagBeeld: () => void) {
  let kaart: Grond | null = null;
  let ik: Punt = [0, 0];
  let spullen: { plekken: Buitenspullen; bijHindernissen: (hindernissen: Hindernis[]) => void } | null = null;
  let lampen = 0;
  const liggend = new WeakMap<Grondlaag, { straat: Buitengrond | null }>();

  /** Zet alles op straat. De plekken in de weg zijn elke keer dezelfde, dus die melden we maar één keer. */
  function zetSpullen(straat: Buitengrond) {
    straat.spullen.zetLampen(lampen);
    if (!spullen) return;
    const hindernissen = straat.spullen.zet(spullen.plekken);
    if (hindernissen.length === 0) return;
    spullen.bijHindernissen(hindernissen);
    spullen.bijHindernissen = () => {};
  }

  function leg(grond: Grondlaag, { gaten, vervangt }: Stationsplek) {
    const { dichtbij, midden, groep } = grond;
    if (!kaart || !dichtbij || liggend.has(grond)) return;
    const stukken = [...kaart.wegdelen, ...kaart.terrein];
    const laag: { straat: Buitengrond | null } = { straat: null };
    liggend.set(grond, laag);
    const openingen = [...gaten, ...vervangt];
    void Promise.race([dichtbij.fotoKlaar, new Promise((los) => setTimeout(los, WACHT_OP_FOTO_MS))]).then(() => {
      if (grond.weg()) return;
      const straat = maakBuitengrond({ grond: dichtbij, midden, openingen, vraagBeeld, begin: ik, kaart: stukken });
      groep.add(straat.groep);
      grond.bijOpruimen(straat.opruimen);
      laag.straat = straat;
      zetSpullen(straat);
    });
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
      const straat = liggend.get(grond)?.straat;
      straat?.volg(plek);
      straat?.spullen.ververs(camera);
    },
    /** Mag later komen dan de straat zelf. */
    zetSpullen(grond: Grondlaag, plekken: Buitenspullen, bijHindernissen: (hindernissen: Hindernis[]) => void) {
      spullen = { plekken, bijHindernissen };
      const straat = liggend.get(grond)?.straat;
      if (straat) zetSpullen(straat);
    },
    zetLampen(grond: Grondlaag, sterkte: number) {
      lampen = sterkte;
      liggend.get(grond)?.straat?.spullen.zetLampen(sterkte);
    },
  };
}
