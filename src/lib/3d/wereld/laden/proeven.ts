import type { Stand } from '../typen';
import type { Wereldbouw } from '../spel/bouwWereld';
import type { Laadstap, Proef } from './klaarzetter';

/** Zo lang wachten we hooguit op elk deel. */
const HOOGSTENS_MS = { straten: 30_000, huizen: 30_000, mensen: 10_000, weer: 6000, laatste: 15_000 };
/** 's Nachts is er soms niemand; dan wachten we niet langer dan dit. */
const NIEMAND_MS = 1500;
/** Zo lang zoeken we op straat naar een plek waar je kunt staan. */
const ZOEK_MS = 15_000;
/** Elke kant even tekenen, zodat alles vast op de grafische kaart staat, en dan nog een paar gewone beelden. */
const [KANTEN, RUSTIG] = [4, 3];
/** Zo lang wachten we hooguit op de stad zoals je die van boven ziet. */
const LUCHT_MS = 7000;
export const DIEP_M = -7;
export const BIJ_STATION = 'Op die plek is nu geen grond. Je begint bij het station.';

type Bouw = Pick<Wereldbouw, 'station' | 'aarde' | 'speler' | 'kijker' | 'reizigers' | 'omgeving' | 'toneel'>;

/**
 * Brengt je naar je beginplek. In de stad komt de straat er pas als jij er bent; daarom hang je daar al, achter het laadscherm, tot er
 * stoep onder je ligt.
 */
function maakPlaatser({ station, speler, kijker, omgeving }: Bouw, begin: Stand | null, meld: (tekst: string) => void) {
  const [eerst, kijk] = [speler.stand(), kijker.kijk.hoek];
  let [staat, sinds] = [begin === null, Infinity];
  function ga(plek: Stand) {
    speler.verplaats(plek);
    kijker.richtLicht();
    kijker.las();
  }
  function geefOp() {
    if (staat) return;
    staat = true;
    ga(eerst);
    kijker.kijk.hoek = kijk;
    meld(BIJ_STATION);
  }
  /** Precies de gekozen plek als daar grond ligt, en anders de stoep ernaast. */
  function vind({ x, z, hoek }: Stand): Stand | null {
    const plek = { x, y: station.grond(x, z), z };
    if (station.navigatie.vloerBij(plek)) return { ...plek, hoek };
    const ernaast = omgeving.landing(plek);
    return ernaast && { ...ernaast, hoek };
  }
  return {
    geefOp,
    /** Sta je waar je begint? */
    klaar(): boolean {
      if (staat || !begin) return true;
      sinds = Math.min(sinds, performance.now());
      const plek = vind(begin);
      const buitenKaart = !station.metStraten || station.straat.weg(begin) === null;
      if (!plek && (buitenKaart || performance.now() - sinds > ZOEK_MS)) geefOp();
      else {
        ga(plek ?? begin);
        kijker.kijk.hoek = begin.hoek;
        staat = plek !== null;
      }
      return staat;
    },
  };
}

/** Tekent vast elke kant een keer, achter het laadscherm. Anders hapert het beeld de eerste keer dat je je omdraait. */
function maakRondblik({ kijker, toneel, aarde }: Bouw, stijgOp: Binnen['stijgOp']) {
  let hangt = Infinity;
  let stadStaat = () => true;
  let [beeld, eerst, bereid]: [number, number, 'nee' | 'bezig' | 'ja'] = [0, 0, 'nee'];
  const draaiRond = (): boolean => {
    if (beeld === 0) eerst = kijker.kijk.hoek;
    beeld++;
    if (beeld <= KANTEN) {
      kijker.kijk.hoek = eerst + (beeld * Math.PI * 2) / KANTEN;
      kijker.las();
    }
    if (beeld === KANTEN) kijker.kijk.hoek = eerst;
    if (beeld <= KANTEN + RUSTIG) return false;
    return luchtKlaar();
  };
  /** Wacht hoog boven je beginplek tot de stad onder je er is. */
  function luchtKlaar(): boolean {
    if (hangt === Infinity) {
      hangt = performance.now();
      if (!stijgOp()) return true;
      stadStaat = aarde.wachtOpBeeld();
      return false;
    }
    return stadStaat() || performance.now() - hangt > LUCHT_MS;
  }
  return {
    /** Tot de grafische kaart alles kent, is er niets te tekenen: je ziet alleen het laadscherm. */
    tekent: () => bereid === 'ja',
    klaar(): boolean {
      if (bereid === 'ja') return draaiRond();
      if (bereid === 'nee') {
        bereid = 'bezig';
        // Lukt het vooraf niet, dan gebeurt het gewoon bij het tekenen.
        toneel.maakKlaar().catch(() => {}).then(() => (bereid = 'ja'));
      }
      return false;
    },
  };
}

/** Wat er van buiten al binnen is. */
export interface Binnen {
  weer: () => boolean;
  vertrekken: () => boolean;
  /** Hangt je hoog in de lucht boven je beginplek. Geeft of je daar nu hangt. */
  stijgOp: () => boolean;
}

/** Bij elk deel van de wereld de vraag: staat het er nu echt? */
export function maakProeven(
  bouw: Bouw, binnen: Binnen, begin: Stand | null, meld: (tekst: string) => void, licht = false,
): { proeven: Record<Laadstap, Proef>; tekent: () => boolean } {
  const { station, aarde, speler, reizigers } = bouw;
  const [plaatser, rondblik] = [maakPlaatser(bouw, begin, meld), maakRondblik(bouw, binnen.stijgOp)];
  let [opPlek, sinds] = [false, Infinity];
  let huizen: ReturnType<Bouw['aarde']['wachtOpHuizen']> | null = null;
  const proef = (stap: Laadstap, af: () => boolean, nodig = false): Proef => ({ af, hoogstens: HOOGSTENS_MS[stap], nodig });
  const proeven = {
    straten: proef('straten', () => {
      // Vragen naar een weg laat de straten harder werken.
      if (station.metStraten && !station.straat.ligt()) {
        station.straat.weg(speler.stand());
        return false;
      }
      opPlek ||= plaatser.klaar();
      return opPlek && aarde.grondLigt(speler.stand(), station.metStraten);
    }, true),
    huizen: proef('huizen', () => {
      if ((begin && !opPlek) || aarde.schuift()) return false;
      const { x, y, z } = speler.stand();
      // Diep onder de grond zie je ze niet, en dan worden ze ook niet opgehaald.
      if (y < DIEP_M) return true;
      huizen ??= aarde.wachtOpHuizen({ x, y, z });
      return huizen.klaar();
    }),
    mensen: proef('mensen', () => {
      if (!binnen.vertrekken()) return false;
      sinds = Math.min(sinds, performance.now());
      return reizigers.mensen().length > 0 || performance.now() - sinds > NIEMAND_MS;
    }),
    weer: proef('weer', binnen.weer),
    laatste: proef('laatste', () => {
      plaatser.geefOp();
      huizen?.stop();
      huizen = null;
      // Op mobiel alleen de zichtbare kant tekenen, zonder alle materialen vooraf te compileren.
      return licht || rondblik.klaar();
    }),
  };
  return { proeven, tekent: rondblik.tekent };
}
