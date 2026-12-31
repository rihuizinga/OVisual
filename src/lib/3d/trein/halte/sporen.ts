import type { Coordinaat, Plattegrond, Stopmoment, TreinOpPerron, Vertrek } from '@/services/ov/types';
import type { Landschapsdoek } from '../../rit/verte';
import type { maakAfval } from '../../wereld/afval/afval';
import type { Navigatie, Plaats, Stand } from '../../wereld/typen';
import { MEESTE, schatReizigers } from '../../reizigers/bezetting';
import type { Treinwereld } from '../treinwereld';
import { laadTreinwereld } from '../voorwerk';
import { maakBanen, type Haltestation } from './banen';
import { maakBezetting, type Bezet } from './bezetting';
import { maakHaltedienst, OVERNAME_M } from './haltedienst';
import type { Haltetrein } from './haltetrein';
import type { Komend } from './kiesTreinen';
import type { MagMee, Reisplan, Ritbron } from '../meerijden/meereis';
import type { Aankomst } from '../meerijden/onderweg';

/** Lukt een trein niet, dan proberen we diezelfde rit zo lang niet opnieuw. */
const OPNIEUW_MS = 60_000;
/** Zo ver voor de stopplek kijken we waar een rijdende trein vandaan komt. */
const RICHTING_M = 300;

/** Van november tot en met maart houden mensen hun jas aan. */
const isKoud = (nu: number) => [10, 11, 0, 1, 2].includes(new Date(nu).getUTCMonth());

/** Wie er in de trein zitten: een schatting naar uur en dag, en bij dezelfde rit steeds dezelfde mensen. */
const zittersVan = (rit: string, nu: number) =>
  ({ drukte: schatReizigers(nu, []) / MEESTE, zaad: Number.parseInt(rit, 10) || rit.length, koud: isKoud(nu) });

/** Even ver voorbij `hier` als `eerder` ervoor lag. */
const verderop = (eerder: Coordinaat, hier: Coordinaat): Coordinaat => ({ lat: 2 * hier.lat - eerder.lat, lng: 2 * hier.lng - eerder.lng });

/** Alles om buiten het station verder te rijden met dezelfde trein. */
export interface Overdracht {
  trein: Treinwereld;
  type: string;
  naam: string;
  plan: Reisplan;
  /** Waar de speler nu is. */
  ik: Plaats;
  /** Zoveel meter is de trein al van zijn stopplek. */
  langs: number;
}

export interface Treinopzet {
  station: Haltestation;
  plattegrond: Plattegrond;
  navigatie: Navigatie;
  /** Vraagt NS welke trein dit is; null als dat niet bekend is. Eén keer per trein, kort voor hij in beeld komt. */
  haalTrein: (vertrek: Vertrek) => Promise<TreinOpPerron | null>;
  /** Laat de speler ergens heen lopen, voor "Instappen" en "Uitstappen". */
  loop: (doel: Stand) => void;
  /** Zit de speler in een rolstoel? Dan stap je in bij een deur met een rolstoelplek. */
  inRolstoel?: () => boolean;
  /** Kun je nu niet met de trein mee? Dan staat dit bij de deur, in plaats van "Instappen". */
  dicht?: string | null;
  /** Het afval van de wereld, en hoe de speler daarin heet. */
  afval?: { wereld: ReturnType<typeof maakAfval>; ik: string };
  /** Zoekt het volgende station en de weg ernaartoe. Zonder deze bron wacht elke trein tot de speler is uitgestapt. */
  rit?: Ritbron;
  /** Kan de wereld dit station bouwen? Alleen dan vertrekt een trein met de speler erin. */
  magMee?: MagMee;
  /** Waar de wereld getekend wordt; nodig voor het spiegelbeeld in de ruiten als de trein door de tunnel vertrekt. */
  toneel?: Landschapsdoek;
  /** De speler is met deze trein het station uit; hierna is de trein van `maakOnderweg`. */
  bijMeerijden?: (overdracht: Overdracht) => void;
  /** Nieuwe trein in de wereld of juist weg, bijvoorbeeld voor het geluid (`voegTreinToe`). */
  bijTrein?: (trein: Haltetrein, komt: boolean) => void;
}

/** Een trein die al reed heeft geen regel op het vertrekbord nodig; op het eindpunt is die er ook niet. */
function alsVertrek({ plan: { etappe, volgende }, naam }: Aankomst, stop: Stopmoment): Vertrek {
  const [soort, bestemming] = naam.split(' naar ') as [string, string];
  return {
    rit: etappe.ritnummer!, naam: soort, bestemming, vervoerder: etappe.vervoerder, via: [], richting: null, meldingen: [], reden: null,
    gepland: stop.gepland, verwacht: stop.verwacht, spoor: volgende.spoor, spoorGewijzigd: false, vervalt: false, opStation: false,
  };
}

/** Laadt treinen op tijd en zet ze op hun spoor, ook een trein die al rijdt met de speler erin. */
export function maakSporen(opzet: Treinopzet, klok: () => number) {
  const { station, plattegrond, haalTrein, afval } = opzet;
  const bezetting = maakBezetting(opzet, klok);
  const { bezet } = bezetting;
  const banen = maakBanen(station, plattegrond);
  const mislukt = new Map<string, number>();
  let gestopt = false;

  async function bouw(komend: Komend, plek: Bezet, staatAl: boolean) {
    const magNog = () => !gestopt && bezet.includes(plek);
    const gemeld = await haalTrein(komend.vertrek);
    const zitters = zittersVan(plek.rit, klok());
    const trein = gemeld && await laadTreinwereld(gemeld, { basis: station.basis, naam: `trein-${plek.rit}`, zitters }, magNog);
    if (!trein) throw new Error('Van deze trein is geen tekening');
    const baan = banen.zoek(komend.spoor, komend.richting, trein);
    if (!baan) {
      trein.opruimen();
      throw new Error('Dit spoor staat niet op de kaart');
    }
    if (afval) trein.koppelAfval(afval.wereld, afval.ik);
    plek.type = gemeld.delen[0]?.type ?? '';
    bezetting.zetIn(plek, trein, baan, maakHaltedienst(plek.verwacht, klok(), { staatAl }));
  }

  return {
    ...bezetting,
    kent: banen.kent,
    /** `staatAl`: je komt net binnen, dus een trein die er al hoort te staan, staat er meteen. */
    laad(komend: Komend, staatAl: boolean) {
      const { rit } = komend.vertrek;
      const plek = bezetting.houdVrij(komend.spoor, komend.vertrek);
      bouw(komend, plek, staatAl).catch(() => {
        mislukt.set(rit, klok());
        if (bezet.includes(plek)) bezetting.haalWeg(plek);
      });
    },
    /** Neemt een rijdende trein over. Null als zijn spoor hier niet op de kaart staat. */
    neemOver(aankomst: Aankomst, vertrekken: readonly Vertrek[]): { plaats: Plaats; draai: number } | null {
      const { trein, type, lokaal, hoek, plan: { etappe, baan, stops, volgende } } = aankomst;
      const vertrek = vertrekken.find(({ rit }) => rit === etappe.ritnummer);
      trein.zetBasis(station.basis);
      const gevonden = banen.zoek(volgende.spoor, verderop(baan.plek(baan.stops[1]! - RICHTING_M), baan.plek(baan.stops[1]!)), trein);
      if (!gevonden) return null;
      for (const plek of bezet.filter(({ spoor }) => spoor === volgende.spoor)) bezetting.haalWeg(plek);
      const plek = bezetting.houdVrij(volgende.spoor, vertrek ?? alsVertrek(aankomst, stops[1]!), stops.slice(1));
      plek.type = type;
      const halte = bezetting.zetIn(plek, trein, gevonden, maakHaltedienst(plek.verwacht, klok(), { vanaf: OVERNAME_M }));
      halte.leg(klok());
      // Meteen, zodat ook het eerste beeld van binnenuit is.
      halte.stand.ikBinnen = true;
      return { plaats: trein.naarWereld(lokaal), draai: trein.hoekInWereld(lokaal.langs, 0) - hoek };
    },
    /** Uit beeld: weg ermee, of met de speler aan boord verder naar het volgende station. */
    rijdUit(plek: Bezet, langs: number, speler: Plaats | undefined) {
      if (!speler) return bezetting.haalWeg(plek);
      const [plan, { type, naam }] = [plek.meereis.plan(), plek];
      const trein = plan && opzet.bijMeerijden ? bezetting.geefDoor(plek) : null;
      if (trein) opzet.bijMeerijden!({ trein, type, naam, plan: plan!, ik: speler, langs });
    },
    kan: (rit: string) => klok() - (mislukt.get(rit) ?? -Infinity) > OPNIEUW_MS && !bezet.some((plek) => plek.rit === rit),
    opruimen() {
      gestopt = true;
      for (const plek of [...bezet]) bezetting.haalWeg(plek);
    },
  };
}
