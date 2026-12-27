import type { Bedienbaar, Plaats, Stand } from '../../wereld/typen';
import { naarBus } from '../binnen/ligging';
import { kiesStoel } from '../binnen/stoelkeuze';
import { afstandTot } from './binnenin';
import { busdingen } from './instap';
import type { Busgebeurtenis } from '../rit/busrit';
import type { Voertuigsoort } from '../soort/typen';
import type { RijdendeBus } from './bus';

/** Na zoveel seconden zegt de app iets over inchecken, en na zoveel dat je in de deur staat. */
const [HERINNER_S, IN_DEUR_S] = [4, 3];
/** Zo lang wacht de chauffeur hooguit op wie "Instappen" koos. */
const WACHT_S = 12;
/** Alleen bij een bus die zo dichtbij is, kijken we of je erin kunt. */
const DICHTBIJ_M = 5;
/** Een paar stappen. */
const STAPPEN_WEG_M = 2;
/** Zo lang na de vertrektijd zeggen we waarom de bus nog wacht. */
const LAADT_MS = 4000;

/** Alles wat je van een bus of tram hoort, behalve het rijden zelf. */
export type Busgeluid = 'kaartpiep' | Busgebeurtenis | 'halte' | 'stopknop';

export interface Buslink {
  /** Ligt er straat bij de volgende halte van deze bus? Anders kun je er niet uit. */
  kanEruit: (bus: RijdendeBus) => boolean;
  /** Waar je na het uitstappen heen loopt, vanaf deze plek naast de deur. */
  doorlopen: (bus: RijdendeBus, buiten: Stand) => Stand;
  bijBericht: (tekst: string) => void;
  speel: (wat: Busgeluid, plek: Plaats, soort: Voertuigsoort['naam']) => void;
}

/** Laat de speler ergens heen lopen. */
export type Buslopen = (plek: Stand, naam: string, na: () => void) => void;

/** Zegt elk ding maar één keer per rit; `meld` geeft terug of het nieuw was. */
function maakMelder(bijBericht: Buslink['bijBericht']) {
  const gemeld = new Set<string>();
  return {
    meld(sleutel: string, tekst: string) {
      if (gemeld.has(sleutel)) return false;
      gemeld.add(sleutel);
      bijBericht(tekst);
      return true;
    },
    sla: (sleutel: string) => void gemeld.add(sleutel),
    begin: () => gemeld.clear(),
  };
}
type Melder = ReturnType<typeof maakMelder>;

/** Hiermee kun je wel een halte mee. */
const WEL_MEE = { bus: 'lijn 61', tram: 'lijn 19 naar Leidschendam' } as const;

/** Vertelt onderweg alleen wat je moet weten. */
function vertelRit(bus: RijdendeBus, nu: number, { kanEruit, speel }: Buslink, { meld }: Melder) {
  const { rit, rijweg: { verder, weg }, vertrek, soort: { naam } } = bus;
  const teLaat = nu - Date.parse(vertrek.verwacht);
  const laadt = rit.fase === 'staat' && !kanEruit(bus);
  if (laadt && rit.stop === 0 && teLaat > LAADT_MS) meld('laadt', `De ${naam} wacht nog: de straat bij ${verder[0]} laadt nog.`);
  if (rit.fase === 'rijdt' && rit.stop > 0) {
    const nieuw = meld(`rijdt ${rit.stop}`, `De ${naam} vertrekt. De volgende halte is ${verder[rit.stop - 1]}.`);
    if (nieuw) speel('halte', bus.stand(), naam);
  }
  if (rit.fase !== 'staat') return;
  if (rit.stop < weg.stops.length - 1) {
    if (rit.stop === 0) return;
    const [hier, straks] = [verder[rit.stop - 1], verder[rit.stop]];
    if (!laadt) meld(`halte ${rit.stop}`, `Halte ${hier}. Blijf zitten voor ${straks}, of stap hier uit.`);
    else meld(`laadt ${rit.stop}`, `Halte ${hier}. De straat bij ${straks} laadt nog. Je kunt hier ook uitstappen.`);
    return;
  }
  if (verder.length > 0) meld('eind', `Halte ${verder.at(-1)}. Verder rijden kan nog niet: stap hier uit.`);
  else if (teLaat >= 0) meld('eind', `Met deze ${naam} kun je nog niet meerijden. Stap weer uit, of neem ${WEL_MEE[naam]}.`);
}

/** Je kaart: ingecheckt of niet. */
function maakKaart({ bijBericht, speel }: Buslink, melder: Melder, soort: () => Voertuigsoort['naam']) {
  let ingecheckt = false;
  return {
    ingecheckt: () => ingecheckt,
    checkIn(lezer: Plaats) {
      ingecheckt = true;
      speel('kaartpiep', lezer, soort());
      bijBericht('Je bent ingecheckt. Goede reis!');
    },
    checkUit(lezer: Plaats) {
      ingecheckt = false;
      melder.sla('incheck');
      speel('kaartpiep', lezer, soort());
      bijBericht('Je bent uitgecheckt.');
    },
    /** Je staat weer buiten. */
    buiten() {
      if (ingecheckt) bijBericht('Je bent vergeten uit te checken. Denk er in het echt aan!');
      ingecheckt = false;
    },
  };
}

/** Een fijne vrije stoel bij deze plek, liever niet vlak achter de wand van de chauffeur: daar zie je weinig. */
function vrijeStoel(bus: RijdendeBus, ik: Plaats): Stand | null {
  const { achterWand, lang } = bus.soort;
  const ver = (plek: Plaats) =>
    Math.hypot(plek.x - ik.x, plek.z - ik.z) + (naarBus(bus.stand(), plek).z < achterWand ? lang : 0);
  const stoel = kiesStoel(bus.zitplekken(), ver);
  return stoel ? { ...stoel.gang, hoek: stoel.hoek } : null;
}

/** Waar je bent, in één zin. */
function zegWaar({ rit, rijweg: { verder }, vertrek, soort }: RijdendeBus, zit: boolean): string {
  const hier = `Je ${zit ? 'zit' : 'staat'} in ${soort.naam} ${vertrek.lijn} naar ${vertrek.bestemming}.`;
  return rit.fase === 'rijdt' && rit.stop > 0 ? `${hier} De volgende halte is ${verder[rit.stop - 1]}.` : hier;
}

/** Lopen door de deur. Zolang je dat doet, wacht de chauffeur op je. */
function maakInstap({ checkIn, checkUit, ingecheckt }: ReturnType<typeof maakKaart>, doorlopen: Buslink['doorlopen']) {
  let loop: Buslopen = () => {};
  let nogEven = 0;
  const klaar = () => void (nogEven = 0);
  return {
    zetLoper: (nieuw: Buslopen) => void (loop = nieuw),
    bezig: () => nogEven > 0,
    ververs: (sec: number) => void (nogEven = Math.max(0, nogEven - sec)),
    stapIn(bus: RijdendeBus, binnen: Stand, lezer: Plaats) {
      nogEven = WACHT_S;
      loop(binnen, `${bus.soort.naam} ${bus.vertrek.lijn}`, () => {
        klaar();
        checkIn(lezer);
        const stoel = vrijeStoel(bus, binnen);
        if (stoel) loop(stoel, 'de stoelen', () => {});
      });
    },
    stapUit(bus: RijdendeBus, buiten: Stand, lezer: Plaats) {
      nogEven = WACHT_S;
      if (ingecheckt()) checkUit(lezer);
      loop(doorlopen(bus, buiten), 'de halte', klaar);
    },
  };
}

/** Uit deze bus kwam je net. Pas als je een paar stappen weg bent geweest, vragen we of je er weer in wilt. */
function maakNetUit() {
  let [net, plek]: [RijdendeBus | null, Plaats | null] = [null, null];
  return {
    is: (bus: RijdendeBus) => bus === net,
    zet: (bus: RijdendeBus | null) => void ([net, plek] = [bus, null]),
    ververs(ik: Plaats) {
      plek ??= { ...ik };
      if (Math.hypot(ik.x - plek.x, ik.z - plek.z) > STAPPEN_WEG_M) net = null;
    },
  };
}

/** Jij en de bus: in- en uitstappen, in- en uitchecken, en wat er onderweg gebeurt. */
export function maakPassagier(link: Buslink) {
  const melder = maakMelder(link.bijBericht);
  const kaart = maakKaart(link, melder, () => bus?.soort.naam ?? 'bus');
  const instap = maakInstap(kaart, link.doorlopen);
  const netUit = maakNetUit();
  let bus: RijdendeBus | null = null;
  let [sinds, inDeur] = [0, 0];

  const knoppenVan = (hier: RijdendeBus) => ({
    binnen: hier === bus, ingecheckt: kaart.ingecheckt(), kanStoppen: hier.rijweg.verder.length > 0,
    checkIn: kaart.checkIn, checkUit: kaart.checkUit,
    stapUit: (buiten: Stand, lezer: Plaats) => instap.stapUit(hier, buiten, lezer),
    stapIn: (binnen: Stand, lezer: Plaats) => instap.stapIn(hier, binnen, lezer),
    drukStop(knop: Plaats) {
      hier.drukStop();
      link.speel('stopknop', knop, hier.soort.naam);
      link.bijBericht(`De ${hier.soort.naam === 'tram' ? 'bestuurder' : 'chauffeur'} weet dat je eruit wilt.`);
    },
  });
  function wissel(nieuw: RijdendeBus | null) {
    if (nieuw === bus) return;
    if (bus) kaart.buiten();
    netUit.zet(bus);
    melder.begin();
    [bus, sinds, inDeur] = [nieuw, 0, 0];
  }

  return {
    bus: () => bus,
    zetLoper: instap.zetLoper,
    dingen: (bussen: readonly RijdendeBus[], ik: Plaats): Bedienbaar[] => bussen
      .filter((een) => (bus ? een === bus : afstandTot(een, ik) < DICHTBIJ_M && !netUit.is(een)))
      .flatMap((een) => busdingen(een, ik, knoppenVan(een))),
    /** Moet deze bus nog even op jou wachten? Verder dan de laatste halte in onze wereld kan hij je niet meenemen. */
    wachtOpJou: (een: RijdendeBus) =>
      instap.bezig() || (een === bus && (een.rit.stop >= een.rijweg.weg.stops.length - 1 || !link.kanEruit(een))),
    ververs(sec: number, nu: number, ik: Plaats, bussen: readonly RijdendeBus[]) {
      wissel(bussen.find((een) => een.binnen(ik)) ?? null);
      instap.ververs(sec);
      if (!bus && !instap.bezig()) netUit.ververs(ik);
      if (!bus) return;
      sinds += sec;
      inDeur = bus.inDeur(ik) ? inDeur + sec : 0;
      if (!kaart.ingecheckt() && sinds > HERINNER_S && !instap.bezig()) {
        melder.meld('incheck', 'Je bent nog niet ingecheckt. Dat doe je bij de paal naast de deur.');
      }
      if (inDeur > IN_DEUR_S && bus.rit.fase === 'staat' && nu >= Date.parse(bus.vertrek.verwacht)) {
        melder.meld('deur', `Stap iets verder de ${bus.soort.naam} in, dan kunnen de deuren dicht.`);
      }
      vertelRit(bus, nu, link, melder);
    },
    /** Waar je bent, als je in de bus bent. */
    waar: (zit: boolean): string | null => bus && zegWaar(bus, zit),
  };
}
