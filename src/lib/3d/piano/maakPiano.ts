import type { Toeval } from '@/lib/rekenen/toeval';
import type { Personagehouding } from '../personage/beweging/beweger';
import type { Handplekken } from '../personage/beweging/hand/klavier';
import type { Speler } from '../wereld/speler';
import type { Bedienbaar, Plaats } from '../wereld/typen';
import { maakHandvolger } from './handen';
import { liedjesOp, zoekLied, type Lied } from './liedjes';
import { maakKlapbeurt } from './meeklappen';
import { maakPianist, type Liedstand, type Score, type Speelwijze } from './pianist';
import { maakSpelmeter } from './spelmeter';
import type { Stationspiano } from './zetPiano';
import type { Klapklank } from '../publiek/publiek';
import type { Optreden } from '../publiek/typen';

/** Het deel van het geluid dat de piano nodig heeft; `geluid.piano` past hierin. */
export interface Pianogeluid {
  aan: (toets: number, kracht: number, plek: Plaats, over?: number) => void;
  uit: (toets: number, over?: number) => void;
  stil: () => void;
  zetKlaar: (toetsen: readonly number[]) => void;
  /** Zolang jij speelt, praat er niemand hardop. */
  zetRustig?: (rustig: boolean) => void;
}

export interface Pianostand {
  /** Jij zit aan de piano. */
  zit: boolean;
  lied: Liedstand | null;
  diep: readonly number[];
  /** De toets die je nu mag indrukken bij meespelen. */
  volgende: number | null;
}

/** Zo lang na een liedje ligt het volgende klaar: tijd om te horen dat er geklapt wordt. */
const VOLGENDE_S = 4;

const NIETS: Pianostand = { zit: false, lied: null, diep: [], volgende: null };
/** Rond het midden van de piano; daar begint iedereen. */
const MIDDEN = Array.from({ length: 30 }, (_, i) => 50 + i);
const BEREIK_M = 1;

interface Opzet {
  piano: Stationspiano;
  speler: Pick<Speler, 'gaZitten' | 'staOp' | 'bezig' | 'stoel' | 'stand'>;
  geluid: Pianogeluid;
  /** Hoe jouw eigen handen klinken als je klapt. */
  klap?: Klapklank;
  bijBericht?: (tekst: string) => void;
  /** In milliseconden; rond de kerst ligt er een ander liedje. */
  klok?: () => number;
  /** Kiest het liedje dat klaarligt als je gaat zitten. */
  toeval?: Toeval;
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

/** Vanaf dit deel op tijd is het een optreden waar mensen echt voor klappen. */
const MOOI = 0.5;
const isMooi = (score: Score | null) => !score || score.raak >= score.van * MOOI;
const zegScore = (score: Score) =>
  `${isMooi(score) ? 'Mooi gespeeld!' : 'Oefenen maar!'} ${score.raak} van de ${score.van} noten op tijd.`;
const toetsenVan = ({ noten }: Lied) => noten.map(({ toets }) => toets);

/** Kiest een willekeurig liedje om zelf te spelen, en niet twee keer achter elkaar hetzelfde. */
function maakKeuze({ klok = Date.now, toeval = Math.random }: Pick<Opzet, 'klok' | 'toeval'>) {
  let vorig = '';
  return {
    onthoud: ({ id }: Lied) => void (vorig = id),
    kies(): Lied {
      const kan = liedjesOp(klok()).filter(({ id }) => id !== vorig);
      return kan[Math.floor(toeval() * kan.length)]!;
    },
  };
}

/** Wie er aan de piano zit, en wat die speelt. */
function maakBank({ piano, speler, geluid, bijBericht = () => {}, ...rest }: Opzet) {
  const { kies, onthoud } = maakKeuze(rest);
  let [zit, gast, gereserveerd]: [boolean, Lied | null, boolean] = [false, null, false];
  /** Het liedje dat net uit is; het blijft in beeld tot het volgende er ligt. */
  let net: { lied: Lied; stand: Liedstand; nog: number } | null = null;
  /** Wat er net gespeeld is, als zin. */
  let laatste = '';
  const meter = maakSpelmeter();
  const pianist = maakPianist(
    { ...geluid, aan: (toets, kracht, over) => geluid.aan(toets, kracht, piano.plek, over) },
    (lied, score) => {
      gast = null;
      if (zit) net = { lied, stand: { ...melder.stand().lied!, loopt: false }, nog: VOLGENDE_S };
      laatste = `Dat was ${lied.naam}. `;
      meter.liedAf(isMooi(score));
      if (zit && score) bijBericht(zegScore(score));
    },
  );
  const melder = maakMelder(piano, () => (
    { zit, lied: zit ? pianist.lied() ?? net?.stand ?? null : null, diep: pianist.diep(), volgende: pianist.volgende() }
  ));
  /** Alles los en het liedje weg. */
  function houdOp() {
    [meter.stop, pianist.stopLied, pianist.losAlles].forEach((doe) => doe());
    [zit, gast, net] = [false, null, null];
    geluid.zetRustig?.(false);
    melder.meld();
  }
  function begin(lied: Lied, hoe: Speelwijze) {
    geluid.zetKlaar(toetsenVan(lied));
    pianist.speel(lied, hoe);
    if (hoe === 'mee') onthoud(lied);
    [laatste, net] = ['', null];
    meter.beginLied(hoe === 'mee');
    melder.meld();
  }
  const legKlaar = () => begin(kies(), 'mee');
  return {
    ...melder, pianist, meter, houdOp, begin,
    zit: () => zit,
    /** Waar het liedje nu is; is het net uit, dan aan het eind. */
    nu: () => net?.lied.duur ?? pianist.nu(),
    /** Na een liedje komt vanzelf het volgende. */
    ververs(sec: number) {
      if (net && (net.nog -= sec) <= 0) legKlaar();
      geluid.zetRustig?.(zit && (pianist.lied()?.loopt ?? false));
    },
    gast: () => gast, stopLied: () => void [pianist.stopLied(), (net = null)],
    gereserveerd: () => gereserveerd,
    houdVrij: (aan: boolean) => void (gereserveerd = aan),
    /** Er wordt voor jou geklapt; dat staat er ook in woorden. */
    applaus(aantal: number) {
      if (!zit) return;
      bijBericht(`${laatste}${aantal === 1 ? 'Iemand klapt' : `${aantal} mensen klappen`} voor je.`);
    },
    /** De vaste plek van de camera zolang je speelt. */
    camera: () => (zit ? piano.camera : null),
    zetGast: (lied: Lied) => void (gast = lied),
    gaSpelen() {
      if (gast || gereserveerd) return;
      zit = true;
      speler.gaZitten(piano.kruk);
      geluid.zetKlaar(MIDDEN);
      legKlaar();
    },
  };
}
type Bank = ReturnType<typeof maakBank>;

const plaatsVan = ({ plek, kruk, sta }: Stationspiano) => ({ plek, kruk, sta });

type Klapbeurt = ReturnType<typeof maakKlapbeurt>;

const maakDing = (piano: Stationspiano, { zit, gast, gereserveerd, gaSpelen }: Bank, klapMee: Klapbeurt): Bedienbaar => ({
  id: 'piano', naam: 'Piano', bereik: BEREIK_M,
  plek: () => piano.plek,
  sta: () => piano.sta,
  handelingen: () => [
    ...(zit() || gast() || gereserveerd() ? [] : [{ id: 'speel', naam: 'Speel piano', doe: gaSpelen }]),
    ...(zit() ? [] : klapMee.handelingen()),
  ],
  reden() {
    if (gast()) return 'Er speelt net iemand. Luister even mee.';
    if (gereserveerd()) return 'Er zit al iemand.';
    return zit() ? 'Je zit aan de piano.' : null;
  },
});

/** De piano zelf: zitten, spelen, liedjes en opstaan. Het scherm luistert mee met `volg`. */
export function maakPiano(opzet: Opzet) {
  const { piano, speler, klok = Date.now } = opzet;
  const [handen, bank] = [maakHandvolger(piano), maakBank(opzet)];
  const { pianist, meter, meld, houdOp } = bank;
  const klapMee = maakKlapbeurt({
    optreden: meter.optreden, ik: speler.stand, klank: opzet.klap, gast: () => bank.gast() !== null,
  });
  const en = <T extends unknown[]>(doe: (...wat: T) => void) => (...wat: T) => {
    doe(...wat);
    meld();
  };
  return {
    dingen: [maakDing(piano, bank, klapMee)] as readonly Bedienbaar[],
    stand: bank.stand,
    volg: bank.volg,
    liedjes: () => liedjesOp(klok()),
    druk: en((toets: number, kracht?: number) => {
      if (!bank.zit()) return;
      pianist.druk(toets, kracht);
      meter.toets(toets);
    }),
    los: en(pianist.los),
    /** Als de app naar de achtergrond gaat of het scherm weg is. */
    losAlles: en(pianist.losAlles),
    /** Waar het liedje nu is, in seconden. */
    nu: bank.nu,
    /** Zonder liedje speel je vrij; ook het volgende komt dan niet vanzelf. */
    stopLied: en(bank.stopLied),
    speel(id: string, hoe: Speelwijze) {
      const lied = zoekLied(id);
      if (bank.zit() && lied) bank.begin(lied, hoe);
    },
    staOp() {
      if (!bank.zit()) return;
      houdOp();
      speler.staOp(piano.sta);
    },
    /** Elk beeld; geeft terug hoe je handen erbij staan. */
    ververs(sec: number): Pick<Personagehouding, 'handen' | 'klap' | 'zonderHoofd'> & { gebaar?: 'klappen' } {
      // Opgestegen of ergens anders neergezet: dan zit je hier niet meer.
      if (bank.zit() && speler.stoel() !== piano.kruk) houdOp();
      pianist.ververs(sec);
      meter.ververs(sec, pianist.lied() !== null);
      bank.ververs(sec);
      meld();
      const plekken = handen.ververs(bank.stand().diep);
      // De camera hangt boven je schouders: je eigen hoofd zou voor je handen zitten.
      return bank.zit() ? { handen: plekken, zonderHoofd: 'zittend' } : klapMee.ververs(sec);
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
    /** Houdt de kruk vrij voor iemand die er zo gaat spelen of nog opstaat. */
    houdVrij: bank.houdVrij,
    bezet: (): 'jij' | 'gast' | null => (bank.zit() ? 'jij' : bank.gast() || bank.gereserveerd() ? 'gast' : null),
    /** Voor wie luistert: of er gespeeld wordt, en wanneer het af is. */
    optreden: { ...meter.optreden, plek: piano.plek, slecht: pianist.slecht } satisfies Optreden,
    applaus: bank.applaus, camera: bank.camera,
    ...plaatsVan(piano),
    opruimen: houdOp,
  };
}

export type Piano = ReturnType<typeof maakPiano>;
