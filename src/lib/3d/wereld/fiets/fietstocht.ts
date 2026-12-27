import { plekOpRoute, stuurNaar, type Fietsbeeld, type Rijdbaar } from '../../fiets';
import type { Werk } from '../../navigatie/werk';
import { dichtstOpLijn, maakPadzoeker, padLengte, type Punt } from '../../spoor/spoorpad';
import { STIL, type Stuur } from '../bediening';
import { STRAAT_M } from '../plaats/straat';
import type { Tocht } from '../plaats/verreweg';
import type { Loopwensen, Plaats, Stand } from '../typen';
import { HOOGTE_M, zoekFietsweg, type Straatgrond } from './fietsweg';

/** Zo ver van het station ligt de straat er altijd. Verder weg komt hij pas als je in de buurt bent, en gaat de rit in stukken. */
/** Is er nog zoveel van dit stuk over, dan zoeken we het volgende alvast; zo fiets je door zonder te stoppen. */
const VERDER_M = 45;
/** Zoveel milliseconden per beeld zoeken we aan de weg. */
const WERK_MS = 8;
const [AANGEKOMEN_M, REMMEN_MS2] = [1.2, 2];
/** Staat er iets in de weg, dan rijd je na een poosje een stukje achteruit; lukt het dan nog niet, dan zeggen we dat. */
const [GEDULD_S, ACHTERUIT_S, POGINGEN] = [5, 1.2, 3];
const ZOEKT = 'Even kijken hoe je daar fietst.';
const NIET_MET_FIETS = 'Met de fiets kom ik daar niet. Zet eerst je fiets neer. Dan loop ik erheen.';
const EERST_NAAR_BUITEN = 'Loop eerst met je fiets naar buiten.';
const KOMT_NIET_VERDER = 'Hier kom ik niet verder. Stuur zelf een stukje, of kies opnieuw.';
const STAAT_STIL = 'Je staat stil.';
/** Als je op de grond tikte. */
const EIGEN_PLEK = 'de plek die je aantikte';

interface Mijnfiets {
  stand: () => Fietsbeeld;
  stapOp: () => void;
}

interface Opzet extends Straatgrond {
  rijdbaar: Rijdbaar;
  /** De weg te voet, ook als die verder gaat dan de straat die er ligt. */
  zoekTocht: (van: Plaats, naar: Plaats, wensen?: Loopwensen) => Promise<Tocht | null>;
  /** De fiets die je nu bij je hebt. */
  fiets: () => Mijnfiets | null;
}

interface Doel {
  naam: string | null;
  bijBericht: (tekst: string) => void;
}

type Verder = Tocht['verder'];

/** Een stuk weg dat nu wordt uitgezocht. */
interface Zoekend {
  werk: Werk<Punt[] | null> | null;
  /** Hoe het na dit stuk verdergaat. */
  verder: Verder;
}

interface Rit {
  padplek: ReturnType<typeof maakPadzoeker>;
  lengte: number;
  langs: number;
  verder: Verder;
  stil: number;
  achteruit: number;
  pogingen: number;
}

const isThuis = ({ x, z }: Plaats) => Math.max(Math.abs(x), Math.abs(z)) < STRAAT_M;

/** Hoe hard: rustig door een bocht, en op tijd remmen voor het eind. */
function tempoNaar({ snelheid, modus }: Fietsbeeld, over: number, bocht: number): number {
  if (modus !== 'rijden') return bocht > 1 ? 0.35 : 1;
  if (snelheid ** 2 / (2 * REMMEN_MS2) > over - AANGEKOMEN_M / 2) return snelheid > 0.6 ? -1 : 0.2;
  return bocht > 0.5 && snelheid > 2.6 ? 0 : bocht > 0.5 ? 0.5 : 1;
}

function maakRit(route: readonly Punt[], ik: Plaats, verder: Verder): Rit {
  const { langs } = dichtstOpLijn(route, [ik.x, ik.z]);
  return { padplek: maakPadzoeker(route), lengte: padLengte(route), langs, verder, stil: 0, achteruit: 0, pogingen: 0 };
}

/** Geeft het stuur, `er` als dit stuk uit is, en `vast` als het niet lukt. */
function rijd(nu: Rit, sec: number, ik: Fietsbeeld, rijdbaar: Rijdbaar): Stuur | 'er' | 'vast' {
  const langs = plekOpRoute(nu.padplek, ik, nu.langs, nu.lengte);
  if (langs > nu.langs + 0.05) nu.stil = 0;
  else nu.stil += sec;
  nu.langs = Math.max(langs, nu.langs);
  const over = nu.lengte - langs;
  if (over < AANGEKOMEN_M && Math.abs(ik.snelheid) < (ik.modus === 'rijden' ? 0.7 : 2)) return 'er';
  if (nu.stil > GEDULD_S) {
    [nu.stil, nu.achteruit] = [0, ACHTERUIT_S];
    if (++nu.pogingen > POGINGEN) return 'vast';
  }
  const { opzij, bocht } = stuurNaar(ik, nu.padplek, langs, rijdbaar);
  if ((nu.achteruit -= sec) > 0) return { opzij: -opzij, vooruit: -1, rennen: false };
  return { opzij, vooruit: tempoNaar(ik, over, bocht), rennen: false };
}

/** Zoekt stuk voor stuk de weg naar één doel. Vraag na `werk` met `klaar` of er iets gevonden is. */
function maakStukken(opzet: Opzet, doel: Plaats) {
  let zoekend: Zoekend | null = null;
  let mislukt = false;
  function etappe(vraag: () => Promise<Tocht | null>, van: () => Plaats | undefined) {
    zoekend = { werk: null, verder: null };
    const dit = zoekend;
    void vraag().then((tocht) => {
      const [ik, eind] = [van(), tocht?.route.at(-1)];
      if (zoekend !== dit) return;
      if (ik && tocht && eind) Object.assign(dit, { werk: zoekFietsweg(opzet, ik, eind, tocht.verder !== null), verder: tocht.verder });
      else mislukt = true;
    });
  }
  return {
    etappe,
    bezig: () => zoekend !== null,
    mislukt: () => mislukt,
    begin(ik: Plaats, van: () => Plaats | undefined) {
      if (isThuis(ik) && isThuis(doel)) zoekend = { werk: zoekFietsweg(opzet, ik, doel, false), verder: null };
      else etappe(() => opzet.zoekTocht(ik, doel, { zonderTrappen: true }), van);
    },
    /** Een paar milliseconden verder zoeken; geeft het gevonden stuk. */
    werk(): { route: Punt[]; verder: Verder } | null {
      const { werk, verder } = zoekend ?? {};
      if (!werk) return null;
      const tot = performance.now() + WERK_MS;
      let stap = werk.next();
      while (!stap.done && performance.now() < tot) stap = werk.next();
      if (!stap.done) return null;
      zoekend = null;
      mislukt = !stap.value;
      return stap.value && { route: stap.value, verder: verder ?? null };
    },
  };
}

interface Opdracht extends Doel {
  stukken: ReturnType<typeof maakStukken>;
  rit: Rit | null;
}

/** Brengt je op de fiets naar een plek: rijden waar het mag, lopen waar het moet. Stuur je zelf, dan neem je het over. */
export function maakFietstocht(opzet: Opzet) {
  const { grond, fiets, rijdbaar } = opzet;
  let nu: Opdracht | null = null;
  const laatLos = () => void (nu = null);
  const ik = () => fiets()?.stand();
  const opStraat = ({ x, y, z }: Plaats) => Math.abs(y - grond(x, z)) < HOOGTE_M;

  function zegEnStop({ bijBericht }: Doel, tekst: string | null) {
    laatLos();
    if (tekst) bijBericht(tekst);
    return null;
  }
  function zoek(opdracht: Opdracht, hier: Plaats) {
    const { stukken, naam, bijBericht, rit } = opdracht;
    const stuk = stukken.werk();
    if (stuk) {
      opdracht.rit = maakRit(stuk.route, hier, stuk.verder);
      fiets()?.stapOp();
      if (!rit && naam) bijBericht(`Je fietst naar: ${naam}.`);
    } else if (rit?.verder && !stukken.bezig() && rit.lengte - rit.langs < VERDER_M) {
      stukken.etappe(rit.verder, ik);
      rit.verder = null;
    }
  }

  return {
    begin(plekken: readonly Stand[], naam: string | null, bijBericht: Doel['bijBericht']) {
      const hier = ik();
      laatLos();
      if (!hier) return;
      if (!opStraat(hier)) return bijBericht(EERST_NAAR_BUITEN);
      const doel = plekken.find(opStraat);
      if (!doel) return bijBericht(NIET_MET_FIETS);
      nu = { naam, bijBericht, stukken: maakStukken(opzet, doel), rit: null };
      nu.stukken.begin(hier, ik);
      bijBericht(ZOEKT);
    },
    /** Waar je nu heen fietst, om te tonen; null als je zelf stuurt. */
    doel: () => (nu?.rit ? (nu.naam ?? EIGEN_PLEK) : null),
    stop: () => void (nu && zegEnStop(nu, nu.rit && STAAT_STIL)),
    /** Elk beeld, met wat je zelf stuurt. Geeft het stuur voor deze rit, of null als je zelf rijdt. */
    ververs(sec: number, zelf: Stuur): Stuur | null {
      const hier = ik();
      if (!hier || zelf.vooruit !== 0 || zelf.opzij !== 0) laatLos();
      if (!nu || !hier) return null;
      zoek(nu, hier);
      const { rit, stukken, naam } = nu;
      if (!rit) return stukken.mislukt() ? zegEnStop(nu, NIET_MET_FIETS) : STIL;
      const stuur = rijd(rit, sec, hier, rijdbaar);
      if (stuur === 'vast' || (stuur === 'er' && stukken.mislukt())) return zegEnStop(nu, KOMT_NIET_VERDER);
      if (stuur !== 'er') return stuur;
      // Aan het eind van een stuk wacht je tot het volgende bekend is.
      return stukken.bezig() || rit.verder ? STIL : zegEnStop(nu, naam && `Je bent er: ${naam}.`);
    },
  };
}
