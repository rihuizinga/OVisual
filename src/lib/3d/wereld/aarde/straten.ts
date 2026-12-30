import type { Coordinaat } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import type { Fietsbron } from '../../fiets';
import type { Buitenspullen } from '../../omgeving/spullen';
import { maakBuitengrond, splitsKaart, splitsSpullen } from '../../omgeving/straat';
import type { Punt } from '../../spoor/spoorpad';
import { infobordenBij, type Leesbord } from '../../omgeving/bijzonder/markt/infoborden/lezen';
import { marktZitplekken } from '../../omgeving/bijzonder/markt/zitplekken';
import type { Bedienbaar, Hindernis, Plaats, Zitplek } from '../typen';
import type { Stationsplek } from './aarde';
import type { Grondlaag } from './grondlaag';
import { maakVerrelegger } from './verrelegger';

type Meld = (hindernissen: Hindernis[]) => void;
type Buitengrond = ReturnType<typeof maakBuitengrond>;

/** Waar het station de straat openhoudt. */
const openVoor = ({ gaten, vervangt }: Stationsplek) => [...gaten, ...vervangt];
const opMarkt = (kaart: { midden: Coordinaat } | null | false, ik: Plaats) => (kaart ? marktZitplekken(kaart.midden, ik) : []);
type Lees = (bord: Leesbord) => void;
/** Borden die je kunt lezen; `lees` brengt je oog erheen. */
const bordenOpMarkt = (kaart: { midden: Coordinaat } | null | false, ik: Plaats, lees: Lees): Bedienbaar[] =>
  (kaart ? infobordenBij(kaart.midden, ik, lees) : []);

type Fietsrij = Pick<Buitengrond['spullen'], 'fietsen' | 'verbergFietsen'>;
const maakFietsbron = (rijen: (grond: Grondlaag) => readonly (Fietsrij | undefined)[]) => (grond: () => Grondlaag): Fietsbron => ({
  bij: (ik) => rijen(grond()).flatMap((rij) => rij?.fietsen(ik) ?? []),
  verberg: (ids) => rijen(grond()).forEach((rij) => rij?.verbergFietsen(ids)),
});

/** Legt echte straten over de luchtfoto van een station, ook als je later terugkomt. Ze verdwijnen samen met hun grond. */
export function maakStratenlegger(vraagBeeld: () => void) {
  let [ik, lampen]: [Punt, number] = [[0, 0], 0];
  // De straten en spullen horen bij één station; een ander station begint zonder.
  let kaart: { grond: Grond; midden: Coordinaat } | null = null;
  let spullen: { plekken: Buitenspullen; bijHindernissen: Meld; midden: Coordinaat } | null = null;
  const liggend = new WeakMap<Grondlaag, Buitengrond>();
  const verre = maakVerrelegger(vraagBeeld);

  /** Zet alles op straat. De plekken in de weg zijn elke keer dezelfde, dus die melden we maar één keer. */
  function zetSpullen(straat: Buitengrond, midden: Coordinaat) {
    straat.spullen.zetLampen(lampen);
    if (spullen?.midden !== midden) return;
    const { bij, verderop } = splitsSpullen(spullen.plekken, midden);
    verre.zetSpullen(verderop, spullen.bijHindernissen);
    const hindernissen = straat.spullen.zet(bij);
    if (hindernissen.length === 0) return;
    spullen.bijHindernissen(hindernissen);
    spullen.bijHindernissen = () => {};
  }

  function leg(grond: Grondlaag, station: Stationsplek) {
    const { dichtbij, midden, groep } = grond;
    if (kaart?.midden !== midden || !dichtbij || liggend.has(grond)) return;
    const { bij: stukken, verderop } = splitsKaart([...kaart.grond.wegdelen, ...kaart.grond.terrein], midden);
    // Niet wachten op de luchtfoto: de straat ligt er meteen en krijgt later de tint van de foto.
    const opening = { openingen: openVoor(station), begin: ik, fotoKlaar: dichtbij.fotoKlaar };
    const straat = maakBuitengrond({ ...opening, grond: dichtbij, midden, kaart: stukken, vraagBeeld });
    groep.add(straat.groep);
    grond.bijOpruimen(straat.opruimen);
    liggend.set(grond, straat);
    verre.leg(grond, verderop);
    zetSpullen(straat, midden);
  }

  return {
    zetKaart(nieuw: Grond, midden: Coordinaat) {
      kaart = { grond: nieuw, midden };
      // De bomen van een vorig station horen hier niet.
      if (spullen?.midden !== midden) verre.zetSpullen(null, () => {});
    },
    leg,
    /** Legt ze meteen mee als deze laag bij een station hoort. */
    metStraten<L extends { grond: Grondlaag }>(laag: L, plek: Coordinaat | Stationsplek): L {
      if ('midden' in plek) leg(laag.grond, plek);
      return laag;
    },
    volg(grond: Grondlaag, plek: Punt, camera: Plaats) {
      ik = plek;
      liggend.get(grond)?.volg(plek);
      liggend.get(grond)?.spullen.ververs(camera);
      verre.volg(grond, plek, camera);
    },
    breidUit: verre.breidUit,
    /** Mag later komen dan de straat zelf. */
    zetSpullen(grond: Grondlaag, plekken: Buitenspullen, bijHindernissen: Meld, midden: Coordinaat) {
      spullen = { plekken, bijHindernissen, midden };
      if (liggend.has(grond)) zetSpullen(liggend.get(grond)!, midden);
    },
    /** Plaatsen op de straatbanken vlak bij jou, ook in het centrum en op de Markt. */
    zitplekken: (grond: Grondlaag, ik: Plaats): Zitplek[] =>
      [...(liggend.get(grond)?.spullen.zitplekken(ik) ?? []), ...verre.zitplekken(grond, ik), ...opMarkt(liggend.has(grond) && kaart, ik)],
    fietsen: maakFietsbron((grond) => [liggend.get(grond)?.spullen, verre.straat(grond)]),
    infoborden: (grond: Grondlaag, ik: Plaats, lees: Lees) => bordenOpMarkt(liggend.has(grond) && kaart, ik, lees),
    zetLampen(grond: Grondlaag, sterkte: number) {
      lampen = sterkte;
      liggend.get(grond)?.spullen.zetLampen(sterkte);
      verre.zetLampen(grond, sterkte);
    },
  };
}
