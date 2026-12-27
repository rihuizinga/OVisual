import type { Speler } from '../speler';
import { OPSTAAN } from './zitten';
import type { Bedienbaar, Gebaar, Handeling, Navigatie, Plaats, Stand } from '../typen';
import { dingenRondom, getikt, kiesDing, plat, rechtErheen, staErbij, type Kijklijn } from './kiesDing';

export interface Keuze {
  id: string;
  naam: string;
}

/** Het ding dat nu een knop in beeld heeft. */
export interface Aanbod extends Keuze {
  handelingen: readonly Keuze[];
  /** Waarom er nu niets kan. */
  reden: string | null;
}

export interface Gebruiksstand {
  ding: Aanbod | null;
  /** Wat je uit je tas kunt eten of drinken. */
  tas: readonly Keuze[];
}

export const NIETS: Gebruiksstand = { ding: null, tas: [] };

interface Opzet {
  dingen: () => readonly Bedienbaar[];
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
/** Loop je zo ver weg, dan ben je er klaar mee. */
const LOS_M = 3;
/** Wie rent, wil ergens heen. */
const RENT_MS = 2.4;
/** Meer stippen in beeld leiden af. */
export const STIPPEN = 5;
const KAN_NIET = 'Dat kan nu niet meer.';

const kort = ({ id, naam }: Keuze): Keuze => ({ id, naam });

/** Meldt alleen wat er echt verandert. */
function maakMelder(bijGebruik: Opzet['bijGebruik']) {
  let gemeld = JSON.stringify(NIETS);
  return (ding: Bedienbaar | null, tas: readonly Handeling[]) => {
    const nieuw: Gebruiksstand = {
      ding: ding && { ...kort(ding), handelingen: ding.handelingen().map(kort), reden: ding.reden?.() ?? null },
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
    begin(handeling: Handeling, naar?: Plaats) {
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
  /** Zelf aangetikt of uit de lijst gekozen: dan wisselt de knop niet vanzelf. */
  let gekozen = false;
  let rustig = false;
  let stippen: Bedienbaar[] = [];
  return {
    ding: () => ding,
    stippen: () => stippen,
    /** Wat je verder dichtbij kunt aantikken. Alleen als je staat of slentert: wie rent, kijkt niet om zich heen. */
    zoekStippen() {
      const ander = rustig ? dingenRondom(dingen(), speler.stand(), ding?.id ?? null) : [];
      stippen = [];
      for (const wat of ander) {
        if (stippen.length === STIPPEN) break;
        // Niets achter een muur of een dicht rolluik.
        if (zichtbaar(wat.plek()) && rechtErheen(wat, speler.stand(), navigatie)) stippen.push(wat);
      }
    },
    wijsAan: (wat: Bedienbaar) => void ([ding, gekozen] = [wat, true]),
    ververs(snelheid: number) {
      rustig = speler.bezig() === 'lopen' && !speler.onderweg() && snelheid <= RENT_MS;
      if (speler.bezig() === 'zitten') return void ([ding, gekozen] = [dingen().find(({ id }) => id === OPSTAAN) ?? null, false]);
      // Net opgestaan: 'Sta op' slaat nergens meer op.
      if (ding?.id === OPSTAAN) [ding, gekozen] = [null, false];
      const loopt = speler.bezig() === 'lopen';
      // Wat er niet meer is, zoals opstaan als je al staat, laat je los.
      // Een ding kan ook andere knoppen krijgen, zoals het rek waar je net een fiets uit huurde.
      const zelfde = gekozen && ding ? dingen().find(({ id }) => id === ding?.id) : undefined;
      const dichtbij = zelfde && plat(speler.stand(), zelfde.plek()) < LOS_M;
      if (loopt && gekozen && ding && (speler.onderweg() || dichtbij)) return void (ding = zelfde ?? ding);
      gekozen = false;
      ding = rustig ? kiesDing(dingen(), speler.stand(), navigatie, ding?.id ?? null) : null;
    },
  };
}

/** Eén knop voor alles wat je kunt gebruiken: van kaartautomaat tot schap in de winkel. */
export function maakGebruik({ dingen, tas, speler, navigatie, loop, bijGebruik, bijBericht, ...opzet }: Opzet) {
  const { bedoelt = (ding: Bedienbaar) => ding, zichtbaar = () => true } = opzet;
  const [keuze, gebaren, melder] = [maakKeuze({ dingen, speler, navigatie, zichtbaar }), maakGebaren(), maakMelder(bijGebruik)];
  const meld = () => melder(keuze.ding(), tas());
  let sinds = ELKE_S;

  function voer(handeling: Handeling, plek?: Plaats) {
    gebaren.begin(handeling, plek);
    handeling.doe();
    meld();
  }

  /** Loopt er zo nodig heen, draait ernaartoe en doet daar `na`. */
  function erheen(wat: Bedienbaar, na: () => void) {
    keuze.wijsAan(wat);
    const daar = () => {
      const [{ x, z }, ik] = [wat.plek(), speler.stand()];
      speler.kijkNaar(Math.atan2(x - ik.x, ik.z - z));
      na();
    };
    const sta = wat.sta?.();
    if (!sta || staErbij(wat, speler.stand())) return daar();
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
    plekken: () => ({ ding: keuze.ding()?.plek() ?? null, rondom: keuze.stippen().map((wat) => wat.plek()) }),
    /** Hoe je personage er nu bij staat, zolang het iets doet. */
    gebaar: gebaren.nu,
    reik: gebaren.reik, scan: gebaren.scan,
    doe(id: string) {
      const wat = keuze.ding();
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
      const handeling = tas().find((een) => een.id === id);
      if (handeling) voer(handeling);
    },
    /** Geeft terug of je iets raakte. */
    tik(lijn: Kijklijn): boolean {
      const wat = speler.bezig() === 'lopen' ? getikt(dingen(), speler.stand(), lijn) : null;
      if (wat) erheen(bedoelt(wat), meld);
      return wat !== null;
    },
  };
}

export type Gebruik = ReturnType<typeof maakGebruik>;
