import type { Handplekken } from '../personage/beweging/hand/klavier';
import type { Speler } from '../wereld/speler';
import type { Bedienbaar, Plaats } from '../wereld/typen';
import { maakHandvolger } from './handen';
import { ALLE_LIEDJES, liedjesOp, type Lied } from './liedjes';
import { maakPianist, type Liedstand, type Speelwijze } from './pianist';
import type { Stationspiano } from './zetPiano';

/** Het deel van het geluid dat de piano nodig heeft; `geluid.piano` past hierin. */
export interface Pianogeluid {
  aan: (toets: number, kracht: number, plek: Plaats, over?: number) => void;
  uit: (toets: number, over?: number) => void;
  stil: () => void;
  zetKlaar: (toetsen: readonly number[]) => void;
}

export interface Pianostand {
  /** Jij zit aan de piano. */
  zit: boolean;
  lied: Liedstand | null;
  diep: readonly number[];
  /** De toets die je nu mag indrukken bij meespelen. */
  volgende: number | null;
}

const NIETS: Pianostand = { zit: false, lied: null, diep: [], volgende: null };
/** Rond het midden van de piano; daar begint iedereen. */
const MIDDEN = Array.from({ length: 30 }, (_, i) => 50 + i);
const BEREIK_M = 1;

interface Opzet {
  piano: Stationspiano;
  speler: Pick<Speler, 'gaZitten' | 'staOp' | 'bezig' | 'stoel'>;
  geluid: Pianogeluid;
  bijBericht?: (tekst: string) => void;
  /** In milliseconden; rond de kerst ligt er een ander liedje. */
  klok?: () => number;
}

/** Een andere speler dan jij, zoals een reiziger. */
export interface Gastspeler {
  /** Waar zijn handen heen gaan; geef dit elk beeld door aan zijn houding. */
  handen: () => Handplekken;
  /** Waar zodra het liedje uit is. */
  klaar: () => boolean;
  stop: () => void;
}

/** Vertelt het scherm en de toetsen wat er verandert, en alleen dan. */
function maakMelder(piano: Stationspiano, lees: () => Pianostand) {
  const luisteraars = new Set<() => void>();
  let [stand, getekend] = [NIETS, JSON.stringify(NIETS)];
  return {
    stand: () => stand,
    volg(luister: () => void) {
      luisteraars.add(luister);
      return () => void luisteraars.delete(luister);
    },
    meld() {
      const nieuw = lees();
      const tekst = JSON.stringify(nieuw);
      if (tekst === getekend) return;
      [stand, getekend] = [nieuw, tekst];
      piano.zetToetsen(new Set(nieuw.diep), new Set(nieuw.volgende === null ? [] : [nieuw.volgende]));
      luisteraars.forEach((luister) => luister());
    },
  };
}

const zoekLied = (id: string) => ALLE_LIEDJES.find((een) => een.id === id);
const toetsenVan = ({ noten }: Lied) => noten.map(({ toets }) => toets);

/** Wie er aan de piano zit, en wat die speelt. */
function maakBank({ piano, speler, geluid, bijBericht = () => {} }: Opzet) {
  let [zit, gast]: [boolean, Lied | null] = [false, null];
  const pianist = maakPianist(
    { ...geluid, aan: (toets, kracht, over) => geluid.aan(toets, kracht, piano.plek, over) },
    (lied, hoe) => {
      gast = null;
      if (zit && hoe === 'mee') bijBericht(`Mooi gespeeld! Dat was ${lied.naam}.`);
    },
  );
  const melder = maakMelder(piano, () => (
    { zit, lied: zit ? pianist.lied() : null, diep: pianist.diep(), volgende: pianist.volgende() }
  ));
  /** Alles los en het liedje weg. */
  function houdOp() {
    pianist.stopLied();
    pianist.losAlles();
    [zit, gast] = [false, null];
    melder.meld();
  }
  function begin(lied: Lied, hoe: Speelwijze) {
    geluid.zetKlaar(toetsenVan(lied));
    pianist.speel(lied, hoe);
    melder.meld();
  }
  return {
    ...melder, pianist, houdOp, begin,
    zit: () => zit,
    gast: () => gast,
    zetGast: (lied: Lied) => void (gast = lied),
    gaSpelen() {
      if (gast) return;
      zit = true;
      speler.gaZitten(piano.kruk);
      geluid.zetKlaar(MIDDEN);
      melder.meld();
    },
  };
}
type Bank = ReturnType<typeof maakBank>;

const maakDing = (piano: Stationspiano, { zit, gast, gaSpelen }: Bank): Bedienbaar => ({
  id: 'piano', naam: 'Piano', bereik: BEREIK_M,
  plek: () => piano.plek,
  sta: () => piano.sta,
  handelingen: () => (zit() || gast() ? [] : [{ id: 'speel', naam: 'Speel piano', doe: gaSpelen }]),
  reden: () => (gast() ? 'Er speelt net iemand. Luister even mee.' : zit() ? 'Je zit aan de piano.' : null),
});

/** De piano zelf: zitten, spelen, liedjes en opstaan. Het scherm luistert mee met `volg`. */
export function maakPiano(opzet: Opzet) {
  const { piano, speler, klok = Date.now } = opzet;
  const [handen, bank] = [maakHandvolger(piano), maakBank(opzet)];
  const { pianist, meld, houdOp } = bank;
  const en = <T extends unknown[]>(doe: (...wat: T) => void) => (...wat: T) => {
    doe(...wat);
    meld();
  };
  return {
    dingen: [maakDing(piano, bank)] as readonly Bedienbaar[],
    stand: bank.stand,
    volg: bank.volg,
    liedjes: () => liedjesOp(klok()),
    druk: en((toets: number, kracht?: number) => void (bank.zit() && pianist.druk(toets, kracht))),
    los: en(pianist.los),
    /** Als de app naar de achtergrond gaat of het scherm weg is. */
    losAlles: en(pianist.losAlles),
    straks: pianist.straks,
    stopLied: en(pianist.stopLied),
    speel(id: string, hoe: Speelwijze) {
      const lied = zoekLied(id);
      if (bank.zit() && lied) bank.begin(lied, hoe);
    },
    staOp() {
      if (!bank.zit()) return;
      houdOp();
      speler.staOp(piano.sta);
    },
    /** De vaste plek van de camera zolang je speelt. */
    camera: () => (bank.zit() ? piano.camera : null),
    /** Elk beeld; geeft terug hoe je handen erbij staan. */
    ververs(sec: number): { handen?: Handplekken } {
      // Opgestegen of ergens anders neergezet: dan zit je hier niet meer.
      if (bank.zit() && speler.stoel() !== piano.kruk) houdOp();
      pianist.ververs(sec);
      meld();
      const plekken = handen.ververs(bank.stand().diep);
      return bank.zit() ? { handen: plekken } : {};
    },
    /**
     * Voor de rol Reizigers: laat iemand anders een liedje spelen als jij er niet zit. Null als de piano bezet is.
     * Loop eerst naar `kruk` met hem, en roep dit aan als hij zit.
     */
    laatSpelen(id: string): Gastspeler | null {
      const lied = zoekLied(id);
      if (bank.zit() || bank.gast() || !lied) return null;
      bank.zetGast(lied);
      bank.begin(lied, 'voor');
      const nog = () => bank.gast() === lied;
      return { handen: handen.nu, klaar: () => !nog(), stop: () => void (nog() && houdOp()) };
    },
    kruk: piano.kruk,
    sta: piano.sta,
    opruimen: houdOp,
  };
}

export type Piano = ReturnType<typeof maakPiano>;
