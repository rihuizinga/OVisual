import type { Speler } from '../speler';
import { OPSTAAN } from './zitten';
import type { Bedienbaar, Gebaar, Handeling, Navigatie, Plaats, Stand } from '../typen';
import { dingenRondom, getikt, kiesDing, plat, rechtErheen, kanErbij, type Kijklijn } from './kiesDing';

export interface Keuze {
  id: string;
  naam: string;
}

/** Het ding dat nu een knop in beeld heeft. */
export interface Aanbod extends Keuze {
  handelingen: readonly Keuze[];
  /** Waarom er nu niets kan. */
  reden: string | null;
  /** Blijft in beeld, ook als je het ding zelf niet ziet. */
  altijd?: true;
  /** Hangt lager, zodat je het gezicht erboven ziet. */
  laag?: true;
}

export interface Gebruiksstand {
  ding: Aanbod | null;
  /** Een tweede knop: opstaan als `ding` je buur is, of praten als `ding` de vrije stoel naast iemand is. */
  erbij: Aanbod | null;
  /** Wat je uit je tas kunt eten of drinken. */
  tas: readonly Keuze[];
}

export const NIETS: Gebruiksstand = { ding: null, erbij: null, tas: [] };

interface Opzet {
  dingen: (tik?: boolean) => readonly Bedienbaar[];
  tas: () => readonly Handeling[];
  speler: Pick<Speler, 'stand' | 'bezig' | 'onderweg' | 'kijkNaar'>;
  navigatie: Navigatie;
  /** Loopt over een veilige weg naar een plek, en doet daar `na`. */
  loop: (plek: Stand, naam: string, na: () => void) => void;
  /** Tik je iets aan dat niet kan, dan bedoel je soms wat ernaast staat. */
  bedoelt?: (ding: Bedienbaar) => Bedienbaar;
  /** Zie je deze plek, of zit er een muur voor? */
  zichtbaar?: (plek: Plaats) => boolean;
  bijGebruik: (stand: Gebruiksstand) => void;
  bijBericht: (tekst: string) => void;
}

const [ELKE_S, GEBAAR_S] = [0.2, 1.4];
/** Een verre route uitrekenen duurt even. Zo vaak kijken we of je al loopt; tot dan blijft je keuze staan. */
const GEDULD = 25;
/** Loop je zo ver weg, dan ben je er klaar mee. */
const LOS_M = 3;
/** Wie rent, wil ergens heen. */
const RENT_MS = 2.4;
/** Meer stippen in beeld leiden af. */
export const STIPPEN = 5;
const KAN_NIET = 'Dat kan nu niet meer.';

/** Ben je al onderweg door de deur, dan hoeft de knop niet meer in beeld te blijven. */
const teZien = (ding: Bedienbaar | null, onderweg: boolean) => (ding?.altijd && onderweg ? null : ding);

const kort = ({ id, naam }: Keuze): Keuze => ({ id, naam });

/** Meldt alleen wat er echt verandert. */
function maakMelder(bijGebruik: Opzet['bijGebruik']) {
  let gemeld = JSON.stringify(NIETS);
  const biedAan = (ding: Bedienbaar | null): Aanbod | null =>
    ding && {
      ...kort(ding), handelingen: ding.handelingen().map(kort), reden: ding.reden?.() ?? null,
      ...(ding.altijd && { altijd: true }), ...(ding.laag && { laag: true }),
    };
  return (ding: Bedienbaar | null, erbij: Bedienbaar | null, tas: readonly Handeling[]) => {
    const nieuw: Gebruiksstand = {
      ding: biedAan(ding),
      erbij: biedAan(erbij),
      tas: tas.map(kort),
    };
    const tekst = JSON.stringify(nieuw);
    if (tekst === gemeld) return;
    gemeld = tekst;
    bijGebruik(nieuw);
  };
}

/** De beweging die je personage maakt als je iets doet. */
function maakGebaren() {
  let [nu, nog, reik]: [Gebaar | null, number, Plaats | undefined] = [null, 0, undefined];
  let scan: ReturnType<NonNullable<Handeling['scan']>> | undefined;
  return {
    nu: () => nu,
    /** Waar je hand naartoe gaat; zonder plek blijft die voor je. */
    reik: () => (nu ? reik : undefined),
    /** Het glas waar je iets voor houdt. */
    scan: () => (nu ? scan : undefined),
    begin(handeling: Pick<Handeling, 'gebaar' | 'scan'>, naar?: Plaats) {
      if (!handeling.gebaar) return;
      scan = handeling.scan?.();
      [nu, nog, reik] = [handeling.gebaar, GEBAAR_S, scan ? undefined : naar];
    },
    ververs(sec: number, snelheid: number) {
      nog -= sec;
      if (nog <= 0 || snelheid > 0.1) nu = null;
    },
  };
}

/** Kiest wat je nu kunt gebruiken: vanzelf wat voor je staat, of wat je zelf aanwees. */
function maakKeuze({ dingen, speler, navigatie, zichtbaar }: Required<Pick<Opzet, 'dingen' | 'speler' | 'navigatie' | 'zichtbaar'>>) {
  let ding: Bedienbaar | null = null;
  /** De tweede knop, als er al een andere is. */
  let erbij: Bedienbaar | null = null;
  /** Zelf aangetikt of uit de lijst gekozen: dan wisselt de knop niet vanzelf. */
  let gekozen = false;
  /** Hoeveel keer we nog wachten tot je begint te lopen naar wat je koos. */
  let geduld = 0;
  let rustig = false;
  let stippen: Bedienbaar[] = [];
  const ver = (wat: Bedienbaar) => plat(speler.stand(), wat.plek());
  const buren = () => dingen().filter(({ zittend }) => zittend).sort((a, b) => ver(a) - ver(b));
  /** Zit je, dan kun je opstaan, en praten met wie bij je zit. */
  function kiesZittend() {
    const [bij, op] = [buren(), dingen().find(({ id }) => id === OPSTAAN) ?? null];
    const buur = bij.find(({ id }) => id === ding?.id) ?? bij[0];
    [ding, erbij, gekozen] = [buur ?? op, buur ? op : null, false];
  }
  /** Naast een vrije stoel zit soms iemand: dan kun je gaan zitten én praten. */
  function kiesErbij(): Bedienbaar | null {
    const eerste = ding?.samen;
    if (!eerste || speler.onderweg()) return null;
    // Alleen wie je ziet: niet iemand achter je of achter een wand.
    const ander = dingen().filter(({ samen, plek, eerst }) => samen && samen !== eerste && eerst?.() !== false && zichtbaar(plek()));
    return kiesDing(ander, speler.stand(), navigatie, erbij?.id ?? null);
  }
  return {
    ding: () => ding,
    erbij: () => erbij,
    /** Bij welke van de twee knoppen deze handeling hoort. */
    met: (id: string) => [ding, erbij].find((wat) => wat?.handelingen().some((een) => een.id === id)) ?? ding,
    plekken: () => ({ ding: ding?.plek() ?? null, erbij: erbij?.plek() ?? null, rondom: stippen.map((wat) => wat.plek()) }),
    /** Wat je verder dichtbij kunt aantikken. Alleen als je staat of slentert: wie rent, kijkt niet om zich heen. */
    zoekStippen() {
      const zit = speler.bezig() === 'zitten';
      const rond = () => (rustig ? dingenRondom(dingen(), speler.stand(), ding?.id ?? null).filter(({ id }) => id !== erbij?.id) : []);
      const ander = zit ? buren().filter(({ id }) => id !== ding?.id) : rond();
      stippen = [];
      for (const wat of ander) {
        if (stippen.length === STIPPEN) break;
        // Niets achter een muur of een dicht rolluik.
        if (zichtbaar(wat.plek()) && (zit || rechtErheen(wat, speler.stand(), navigatie))) stippen.push(wat);
      }
    },
    aanTeTikken: () => ({ lopen: () => dingen(true), zitten: buren, vliegen: () => [] })[speler.bezig()](),
    /** Hoef je er niet heen te lopen, dan is de knop weg zodra het ding weg is. */
    wijsAan: (wat: Bedienbaar, lopen: boolean) => void ([ding, gekozen, geduld] = [wat, true, lopen ? GEDULD : 0]),
    /** Net gebruikt en nu weg, zoals een auto waar je instapte: dan meteen de knoppen van wat er nu is. */
    laatWegLos() {
      if (gekozen && ding && !dingen().some(({ id }) => id === ding?.id)) [ding, gekozen, geduld] = [null, false, 0];
    },
    ververs(snelheid: number) {
      rustig = speler.bezig() === 'lopen' && !speler.onderweg() && snelheid <= RENT_MS;
      if (speler.bezig() === 'zitten') return kiesZittend();
      // Net opgestaan: 'Sta op' slaat nergens meer op.
      if (ding?.id === OPSTAAN) [ding, gekozen] = [null, false];
      const loopt = speler.bezig() === 'lopen';
      // Loop je al, of stuur je zelf, dan is het wachten voorbij.
      geduld = speler.onderweg() || snelheid > 0.1 ? 0 : geduld - 1;
      // Wat er niet meer is, zoals opstaan als je al staat, laat je los.
      // Een ding kan ook andere knoppen krijgen, zoals het rek waar je net een fiets uit huurde.
      const zelfde = gekozen && ding ? dingen().find(({ id }) => id === ding?.id) : undefined;
      const dichtbij = zelfde && !zelfde.voorbij?.() && plat(speler.stand(), zelfde.plek()) < LOS_M;
      if (loopt && gekozen && ding && (speler.onderweg() || geduld > 0 || dichtbij)) ding = zelfde ?? ding;
      else [ding, gekozen] = [rustig ? kiesDing(dingen(), speler.stand(), navigatie, ding?.id ?? null) : null, false];
      erbij = kiesErbij();
    },
  };
}

/** Eén knop voor alles wat je kunt gebruiken: van kaartautomaat tot schap in de winkel. */
export function maakGebruik({ dingen, tas, speler, navigatie, loop, bijGebruik, bijBericht, ...opzet }: Opzet) {
  const { bedoelt = (ding: Bedienbaar) => ding, zichtbaar = () => true } = opzet;
  const [keuze, gebaren, melder] = [maakKeuze({ dingen, speler, navigatie, zichtbaar }), maakGebaren(), maakMelder(bijGebruik)];
  const meld = () => melder(teZien(keuze.ding(), speler.onderweg()), keuze.erbij(), tas());
  let sinds = ELKE_S;

  function voer(handeling: Handeling, plek?: Plaats) {
    gebaren.begin(handeling, plek);
    handeling.doe();
    keuze.laatWegLos();
    meld();
  }

  /** Loopt er zo nodig heen, draait ernaartoe en doet daar `na`. */
  function erheen(wat: Bedienbaar, na: () => void) {
    const daar = () => {
      const [{ x, z }, ik] = [wat.plek(), speler.stand()];
      if (speler.bezig() !== 'zitten') speler.kijkNaar(Math.atan2(x - ik.x, ik.z - z));
      na();
    };
    const sta = wat.sta?.();
      const erbij = !sta || kanErbij(wat, speler.stand(), navigatie);
      keuze.wijsAan(wat, !erbij);
      if (erbij) return daar();
    loop(sta, wat.naam, daar);
    meld();
  }

  return {
    ververs(sec: number, snelheid: number) {
      gebaren.ververs(sec, snelheid);
      sinds += sec;
      if (sinds < ELKE_S) return;
      sinds = 0;
      keuze.ververs(snelheid);
      keuze.zoekStippen();
      meld();
    },
    /** Waar het ding met de knoppen staat, en wat je verder dichtbij kunt aantikken. */
    plekken: keuze.plekken,
    /** Hoe je personage er nu bij staat, zolang het iets doet. */
    gebaar: gebaren.nu, reik: gebaren.reik, scan: gebaren.scan, pakTelefoon: () => gebaren.begin({ gebaar: 'telefoon' }),
    doe(id: string) {
      const wat = keuze.met(id);
      if (!wat) return;
      erheen(wat, () => {
        const handeling = wat.handelingen().find((een) => een.id === id);
        if (handeling) voer(handeling, wat.plek());
        else bijBericht(wat.reden?.() ?? KAN_NIET);
      });
    },
    /** Iets anders kiezen uit de lijst. */
    kies(id: string) {
      const wat = dingen().find((een) => een.id === id);
      if (wat) erheen(wat, meld);
    },
    rondom: (): Keuze[] => dingenRondom(dingen(), speler.stand(), keuze.ding()?.id ?? null).map(kort),
    /** Eten en drinken kan overal. */
    neemUitTas(id: string) {
      tas().filter((een) => een.id === id).forEach((handeling) => voer(handeling));
    },
    /** Geeft terug of je iets raakte. */
    tik(lijn: Kijklijn): boolean {
      const wat = getikt(keuze.aanTeTikken(), speler.stand(), lijn);
      if (wat) {
        const doel = bedoelt(wat);
        const acties = doel.handelingen();
        const actie = acties.length === 1 ? acties[0] : undefined;
        const direct = (doel.samen === 'mens' && actie?.id === 'praat') || (doel.id === 'piano' && actie?.id === 'speel');
        erheen(doel, () => {
          if (!direct || !actie) return meld();
          // Na het lopen kan de pianist bezet zijn of de reiziger al vertrokken.
          const nu = dingen(true).find(d => d.id === doel.id);
          const doe = nu?.handelingen().find(h => h.id === actie.id);
          if (!nu || !doe || (nu.samen === 'mens' && (plat(speler.stand(), nu.plek()) > Math.max(2.5, nu.bereik) || !zichtbaar(nu.plek())))) {
            bijBericht(nu?.reden?.() ?? KAN_NIET);
            return meld();
          }
          voer(doe, nu.plek());
        });
      }
      return wat !== null;
    },
  };
}

export type Gebruik = ReturnType<typeof maakGebruik>;
