import type { Treinbron, Treinfamilie } from '../../geluid/typen';
import type { PadPlek } from '../../spoor/spoorpad';
import type { Houding, Plaats } from '../../wereld/typen';
import { vertrekstand } from '../../wereld/vertrek';
import type { Aanwezige } from '../bediening/bediening';
import type { Treinwereld } from '../treinwereld';
import type { Meestand } from '../meerijden/meereis';
import { inTrein } from './binnen';
import { maakConducteur } from './conducteur';
import type { Dienststand, maakHaltedienst } from './haltedienst';

export { inTrein };

/** Verder weg wacht hij onzichtbaar tot hij aan de beurt is. */
const IN_BEELD_M = 520;
const FAMILIES: readonly Treinfamilie[] = ['sng', 'slt', 'flirt', 'icng', 'icm', 'virm', 'ddz'];

export interface Haltetrein extends Dienststand, Treinbron {
  rit: string;
  spoor: string;
  /** Zoals je het zegt: "Intercity naar Dordrecht". */
  naam: string;
  trein: Treinwereld;
  /** Mogen reizigers nog instappen? Niet meer na het fluitje. */
  instappen: boolean;
  /** Zit of staat de speler in deze trein? Dan blijft hij bestaan. */
  ikBinnen: boolean;
  /** Kan deze trein jou meenemen? Alleen bekend zolang je erin bent. */
  mee: Meestand | null;
  /** Is de vertrektijd voorbij terwijl de trein nog op jou wacht? */
  overtijd: boolean;
  /** Waar de conducteur is en wat hij doet; null als de trein rijdt of er geen perron is. */
  conducteur: Houding | null;
}

/** Iemand die in een rijdende trein zit of staat, met zijn nieuwe plek. */
export interface Meerijder {
  /** Dezelfde naam als in `mensen`; null voor de speler. */
  wie: Aanwezige['wie'] | null;
  plaats: Plaats;
  /** Zoveel is de trein gedraaid, in radialen rechtsom. */
  draai: number;
}

export interface Baanplek {
  /** Loopt met de rijrichting mee. */
  plekOp: (langs: number) => PadPlek;
  /** Waar de neus stilstaat. */
  stop: number;
  /** Tot ongeveer hier tekent een ondergronds station zijn eigen tunnel. */
  eind: number;
}

interface Opzet extends Pick<Haltetrein, 'rit' | 'spoor' | 'naam'> {
  /** Type zoals NS het noemt, voor het geluid. */
  type: string;
  trein: Treinwereld;
  baan: Baanplek;
  dienst: ReturnType<typeof maakHaltedienst>;
  /** Mag de trein vertrekken met de speler erin? */
  magMee: () => boolean;
  /** Waarom wel of niet. */
  meestand?: () => Meestand;
}

/** Het type zoals het geluid het kent. */
export const familieVan = (type: string) => FAMILIES.find((familie) => type.toLowerCase().includes(familie)) ?? 'onbekend';

/** Verschuift de trein en rekent uit waar iedereen die binnen is nu staat. */
function maakRijder(trein: Treinwereld, baan: Baanplek) {
  let gelegd = false;
  return (langs: number, mensen: readonly { wie: Meerijder['wie']; plek: Plaats }[]): Meerijder[] => {
    const binnen = gelegd ? mensen.flatMap(({ wie, plek }) => {
      const lokaal = inTrein(trein, plek);
      return lokaal ? [{ wie, lokaal, hoek: trein.hoekInWereld(lokaal.langs, 0) }] : [];
    }) : [];
    trein.zetOp(baan.plekOp, baan.stop + langs);
    trein.zetRichting(1);
    gelegd = true;
    return binnen.map(({ wie, lokaal, hoek }) =>
      ({ wie, plaats: trein.naarWereld(lokaal), draai: trein.hoekInWereld(lokaal.langs, 0) - hoek }));
  };
}

/** Eén trein aan het perron: rijdt binnen, laat mensen in en uit, en neemt wie binnen is mee als hij vertrekt. */
export function maakHaltetrein({ rit, spoor, naam, type, trein, baan, dienst, magMee, meestand }: Opzet) {
  const rijd = maakRijder(trein, baan);
  const eind = (langs: number) => () => trein.naarWereld({ langs, opzij: 0, hoogte: 1.5 });
  let conducteur = maakConducteur();
  let snelheid = 0;
  const stand: Haltetrein = {
    rit, spoor, naam, trein, fase: 'komt', langs: 0, nog: Infinity,
    instappen: false, ikBinnen: false, conducteur: null, mee: null, overtijd: false,
    familie: familieVan(type), kop: eind(0), staart: eind(trein.lengte), snelheid: () => snelheid,
  };

  function volgConducteur(sec: number) {
    const deur = stand.fase === 'staat' ? trein.conducteursdeur : null;
    const was = stand.conducteur;
    // Onderweg is hij in de trein; daar kan hij langskomen voor de kaartjes.
    if (!was && deur) conducteur = maakConducteur(trein.conducteur?.stapUit());
    stand.conducteur = deur && conducteur.stap(sec, stand.nog, deur);
    if (was && !deur && stand.fase === 'weg') trein.conducteur?.stapIn(was);
  }

  return {
    stand, baan,
    /** Legt de trein alvast neer op zijn plek van nu, voordat hij in beeld komt. */
    leg: (nu: number) => void rijd(dienst.stap(nu, 0, true).langs, []),
    stap(sec: number, nu: number, verwacht: number, ik: Plaats, mensen: readonly Aanwezige[]): Meerijder[] {
      const { langs: was, fase: vorige } = stand;
      Object.assign(stand, dienst.stap(nu, verwacht, trein.deuren.dicht, stand.ikBinnen && !magMee()));
      const { fase, langs, nog } = stand;
      snelheid = fase === 'staat' || fase !== vorige || sec <= 0 ? 0 : (langs - was) / sec;
      // Ook het laatste stukje tot stilstand: anders schuif je in je stoel, en op een traag toestel tot naast het raam.
      const stil = fase === 'staat' && vorige === 'staat';
      const mee = rijd(langs, stil ? [] : [{ wie: null, plek: ik }, ...mensen.map((plek) => ({ wie: plek.wie, plek }))]);
      // Ook als hij net wegrijdt: anders doet de deurknop het nog even.
      if (fase !== 'komt') trein.volgVertrek(fase === 'staat' ? nog : 0, [ik, ...mensen]);
      volgConducteur(sec);
      stand.instappen = fase === 'staat' && trein.kant !== null && vertrekstand(nog).instappen;
      // De trein moet weten waar iedereen nu is, niet waar ze stonden voor hij verschoof.
      const verplaatst = new Map(mee.map(({ wie, plaats }) => [wie, plaats]));
      const hier = verplaatst.get(null) ?? ik;
      stand.ikBinnen = inTrein(trein, hier) !== null;
      stand.mee = stand.ikBinnen ? meestand?.() ?? null : null;
      stand.overtijd = fase === 'staat' && nu > verwacht;
      trein.groep.visible = stand.ikBinnen || langs > -IN_BEELD_M;
      trein.ververs(sec, hier, mensen.map((mens) => ({ ...mens, ...verplaatst.get(mens.wie) })));
      return mee;
    },
  };
}
