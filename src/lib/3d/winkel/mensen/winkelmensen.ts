import { maakKlant, rondAf, volgendeWinkelstap, type Klant } from '@/lib/winkel/mensen/klant';
import { maakMedewerker, volgendePersoneelsstap } from '@/lib/winkel/mensen/personeel';
import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Scanglas, Winkelruimte, Winkelstap } from '@/lib/winkel/mensen/stap';
import { beginRoute, maakDrukte, volgRoute, type Drukte, type Loper, type Omstander, type Poorten } from '../../navigatie';
import type { Houding, Navigatie, Plaats, Stand } from '../../wereld/typen';
import { lengte, maakWegzoeker, REIZIGER, type Wegennet, type Wegzoeker } from './wegzoeker';

interface Opzet {
  ruimte: Winkelruimte;
  navigatie: Wegennet;
  toeval: () => number;
  klanten: number;
  personeel?: number;
  /** Dicht: er komt niemand meer bij, en wie binnen is rekent af en gaat weg. */
  open?: () => boolean;
  /** Waar klanten vandaan komen en weer heen gaan; zonder deze plek verschijnen ze voor de deur. */
  aanloop?: () => Plaats | null;
  /** De poortjes van het station; zonder deze regels blijft een klant voor een dicht poortje staan. */
  poorten?: Poorten | undefined;
  /** Naam van de winkel, om id's uniek te houden. */
  naam: string;
}

/** Iemand in de winkel. Verandert steeds zelf; teken wie `aanwezig` is. */
export interface Winkelmens {
  readonly id: string;
  readonly soort: 'klant' | 'personeel';
  aanwezig: boolean;
  houding: Houding;
  /** De scanner waar diegene nu iets voor houdt. */
  scan?: Scanglas | null;
  /** Wat diegene doet, zoals "in de rij". */
  bezigheid: string;
}

interface Speler extends Winkelmens {
  loper: Loper;
  stap: Winkelstap | null;
  /** Er wordt nog een weg gezocht; tot die er is blijft diegene staan. */
  zoekt: boolean;
  /** `doe` van deze stap is al gebeurd. */
  gedaan?: boolean;
  /** Seconden tot de volgende stap, of tot iemand binnenkomt. */
  nog: number;
  /** Seconden onderweg naar dit doel, en hoelang daarvan al vlakbij. */
  onderweg: number;
  nabij: number;
  /** Vanaf hier is een loopje te lang; dat hangt af van hoe ver het is. */
  geduld: number;
  vraag: () => Winkelstap;
  rondAf?: () => boolean;
  /** Zo vaak achter elkaar kwam diegene niet bij het doel, meestal omdat er iemand voor staat. */
  mis: number;
  /** Klaar met winkelen en op weg terug het station in. */
  naarHuis?: boolean;
}

const TEMPO = { klant: 1.15, personeel: 1.05 };
const NIEUW_NA_SEC = [4, 22] as const;
const GEEN_WEG_SEC = 1.5;
/** Zo vaak probeert iemand het opnieuw; daarna gaat het bezoek gewoon verder, anders komt er nooit een eind aan. */
const PROBEER = 6;
/** Zo ver reikt een arm naar een scanner. */
const ARM_M = 0.95;
/** Staat er iemand in de weg, dan maak je jezelf steeds smaller tot je erlangs kunt. */
const [BREED_M, SMALST_M] = [0.3, 0.05];
/** Zo dichtbij is ook goed als het precieze plekje bezet blijkt. */
const [DICHTBIJ_M, NABIJ_SEC] = [0.7, 3];
/** Zo lang duurt een gewoon loopje hooguit, en een seconde extra per meter; daarna zoekt iemand telkens opnieuw een weg. */
const [LANG_SEC, OPNIEUW_SEC] = [18, 3];

const NIETS = (): Winkelstap => ({ naam: '', doel: null, gebaar: 'staan', duur: 0 });

const plaatsVan = ({ x, y, z }: Stand): Plaats => ({ x, y, z });

function begin(speler: Speler, weg: Wegzoeker, stap = speler.vraag()): Winkelstap {
  [speler.stap, speler.nog, speler.bezigheid] = [stap, stap.duur, stap.naam];
  [speler.onderweg, speler.nabij, speler.geduld] = [0, 0, LANG_SEC];
  [speler.zoekt, speler.gedaan, speler.scan] = [stap.doel !== null, false, null];
  if (!stap.doel) return stap;
  const { plek, hoek, tempo } = speler.loper;
  speler.loper = beginRoute(plek, [plek], tempo, hoek, REIZIGER);
  weg.zoek(plek, plaatsVan(stap.doel), (route) => {
    // Intussen kan diegene al iets anders zijn gaan doen.
    if (speler.stap !== stap) return;
    speler.zoekt = false;
    // Zonder bekende weg blijft iemand even staan en doet nog niets.
    if (!route) return void (speler.nog = GEEN_WEG_SEC);
    speler.loper = beginRoute(plek, route, tempo, hoek, REIZIGER);
    speler.geduld += lengte(route);
  });
  return stap;
}

/** Lukt het laatste stukje niet, dan is vlakbij ook goed. Verder weg: een nieuwe route, en je steeds smaller maken. */
function dringDoor(speler: Speler, doel: Stand, weg: Wegzoeker, sec: number, vast: boolean) {
  const { loper } = speler;
  const nabij = Math.hypot(doel.x - loper.plek.x, doel.z - loper.plek.z) < DICHTBIJ_M;
  speler.onderweg += sec;
  speler.nabij = nabij ? speler.nabij + sec : 0;
  const teLang = speler.onderweg > speler.geduld;
  if (!vast && !teLang && speler.nabij < NABIJ_SEC) return;
  if (teLang) speler.onderweg -= OPNIEUW_SEC;
  loper.route = [loper.plek];
  if (!nabij) {
    // Tot het antwoord er is, telt diegene niet als aangekomen.
    speler.zoekt = true;
    weg.zoek(loper.plek, plaatsVan(doel), (route) => {
      if (speler.loper !== loper) return;
      speler.zoekt = false;
      if (route) [loper.route, loper.volgende] = [route, 1];
    });
  }
  [loper.volgende, loper.stil, loper.terug] = [1, 0, false];
  loper.straal = Math.max(SMALST_M, (loper.straal ?? BREED_M) / 2);
}

interface Omgeving {
  navigatie: Navigatie;
  weg: Wegzoeker;
  drukte: Drukte;
  poorten: Poorten | undefined;
}

/** Ook als er iemand in de weg staat houdt het lopen op. Dan is diegene er nog niet, en kan er ook niets gescand worden. */
function staatErbij({ x, z }: Plaats, { doel, scan }: Winkelstap): boolean {
  if (doel && Math.hypot(doel.x - x, doel.z - z) > DICHTBIJ_M) return false;
  return !scan || Math.hypot(scan.x - x, scan.z - z) < ARM_M;
}

/** Kwam diegene er niet, dan een nieuwe poging. */
function nogEens(speler: Speler, erbij: boolean): boolean {
  speler.mis = erbij || speler.mis >= PROBEER ? 0 : speler.mis + 1;
  if (speler.mis > 0) speler.stap = null;
  return speler.mis > 0;
}

/** Eén stukje lopen, of draaien naar waar je moet kijken als je er bent. */
function loop(speler: Speler, { doel, gebaar }: Winkelstap, { navigatie, weg, drukte, poorten }: Omgeving, sec: number) {
  const { loper } = speler;
  const voortgang = volgRoute(navigatie, loper, sec, drukte, undefined, poorten);
  // Bij een poortje wacht je gewoon op je beurt.
  if (voortgang !== 'klaar' && doel && !loper.poort) dringDoor(speler, doel, weg, sec, voortgang === 'vast');
  const erIs = voortgang === 'klaar' && !speler.zoekt;
  if (erIs && doel) {
    const verschil = kortsteDraai(doel.hoek - loper.hoek);
    loper.hoek += verschil * Math.min(1, sec * 6);
  }
  const snelheid = Math.hypot(loper.vx, loper.vz);
  const lopend = snelheid > 0.1 ? 'lopen' : 'staan';
  Object.assign(speler.houding, { ...loper.plek, hoek: loper.hoek, snelheid, gebaar: erIs ? gebaar : lopend });
  return voortgang;
}

function maakSpeler(id: string, soort: Speler['soort'], sta: Stand, vraag: () => Winkelstap = NIETS): Speler {
  const loper = beginRoute(plaatsVan(sta), [plaatsVan(sta)], TEMPO[soort], sta.hoek);
  const houding: Houding = { ...sta, gebaar: 'staan', snelheid: 0 };
  return {
    id, soort, aanwezig: soort === 'personeel', houding, bezigheid: '', loper, stap: null, zoekt: false, nog: 0, vraag,
    onderweg: 0, nabij: 0, mis: 0, geduld: LANG_SEC,
  };
}

/** Ook de houding gaat mee, anders zie je diegene nog even staan waar de vorige keer eindigde. */
function zetNeer(speler: Speler, sta: Stand) {
  [speler.aanwezig, speler.loper] = [true, beginRoute(plaatsVan(sta), [plaatsVan(sta)], TEMPO.klant, sta.hoek)];
  Object.assign(speler.houding, { ...sta, snelheid: 0, gebaar: 'staan' });
}

/** Een nieuwe klant, met eigen wensen. */
function wordKlant(speler: Speler, ruimte: Winkelruimte, toeval: () => number) {
  const klant: Klant = maakKlant(speler.id, toeval);
  speler.vraag = () => volgendeWinkelstap(klant, ruimte);
  speler.rondAf = () => rondAf(klant, ruimte);
  speler.naarHuis = false;
}

const maakPloeg = (ruimte: Winkelruimte, naam: string, aantal: number, toeval: () => number) =>
  ruimte.plekken.personeel.slice(0, aantal).map((sta, post) => {
    const medewerker = maakMedewerker(`${naam}-personeel-${post}`, post, toeval);
    return maakSpeler(medewerker.id, 'personeel', sta, () => volgendePersoneelsstap(medewerker, ruimte));
  });

/** Klanten, die na elkaar binnenkomen. */
const maakBezoekers = (ruimte: Winkelruimte, naam: string, aantal: number, toeval: () => number) =>
  Array.from({ length: aantal }, (_, i) => {
    const speler = maakSpeler(`${naam}-klant-${i}`, 'klant', ruimte.plekken.buiten);
    wordKlant(speler, ruimte, toeval);
    speler.nog = i * 5 + toeval() * 4;
    return speler;
  });

/** Laat klanten en personeel echt door de winkel lopen: over de vloer, om elkaar heen, en met dezelfde spullen en kassa's als jij. */
export function maakWinkelmensen({ ruimte, navigatie, toeval, klanten, personeel = 1, naam, open = () => true, aanloop, poorten }: Opzet) {
  const { staat, plekken } = ruimte;
  const [drukte, weg] = [maakDrukte(), maakWegzoeker(navigatie)];
  let beurt = 0;
  const ploeg = maakPloeg(ruimte, naam, personeel, toeval);
  const bezoekers = maakBezoekers(ruimte, naam, klanten, toeval);
  const iedereen = [...ploeg, ...bezoekers];

  /** Klaar in de winkel: na een tijdje komt er op deze plek iemand anders binnen. */
  function vertrek(speler: Speler) {
    staat.vertrek(speler.id);
    // Een poortje houdt open zolang er iemand in staat; wie weg is, staat er niet meer.
    speler.loper.plek = plaatsVan(plekken.buiten);
    [speler.aanwezig, speler.stap, speler.scan] = [false, null, null];
    speler.nog = NIEUW_NA_SEC[0] + toeval() * (NIEUW_NA_SEC[1] - NIEUW_NA_SEC[0]);
    wordKlant(speler, ruimte, toeval);
  }

  /** De winkel uit: eerst nog weglopen, als we weten waarheen. */
  function naarHuis(speler: Speler) {
    const doel = speler.naarHuis ? null : aanloop?.();
    if (!doel) return vertrek(speler);
    speler.naarHuis = true;
    begin(speler, weg, { naam: 'weglopen', doel: { ...doel, hoek: speler.loper.hoek }, gebaar: 'staan', duur: 0, klaar: true });
  }

  function binnen(speler: Speler) {
    // Om de beurt een stukje opzij, zodat niemand op dezelfde plek verschijnt.
    const { buiten } = plekken;
    const opzij = ((beurt++ % 3) - 1) * 0.6;
    const plek = aanloop?.() ?? navigatie.stap(plaatsVan(buiten), Math.cos(buiten.hoek) * opzij, Math.sin(buiten.hoek) * opzij);
    zetNeer(speler, { ...plek, hoek: buiten.hoek + Math.PI });
  }

  function beweeg(speler: Speler, sec: number) {
    if (!speler.aanwezig) {
      speler.nog -= sec;
      if (speler.nog <= 0 && open()) binnen(speler);
      return;
    }
    if (speler.stap?.geldig?.() === false || (!open() && speler.rondAf?.())) speler.stap = null;
    const stap = speler.stap ?? begin(speler, weg);
    const voortgang = loop(speler, stap, { navigatie, weg, drukte, poorten }, sec);
    if (speler.zoekt || voortgang !== 'klaar') return;
    const erbij = staatErbij(speler.loper.plek, stap);
    speler.scan = erbij ? stap.scan ?? null : null;
    speler.nog -= sec;
    if (speler.nog > 0) return;
    if (!speler.gedaan && nogEens(speler, erbij)) return;
    if (!speler.gedaan) stap.doe?.();
    if (!speler.gedaan && stap.daarna) return void ([speler.gedaan, speler.nog] = [true, stap.daarna]);
    [speler.stap, speler.scan] = [null, null];
    if (stap.klaar) naarHuis(speler);
  }

  return {
    mensen: iedereen as readonly Winkelmens[],
    /** Waar iedereen staat; geef dit ook aan `ververs` van de winkel, voor de poortjes. */
    plekken: (soort?: Speler['soort']): Plaats[] =>
      iedereen.filter((een) => een.aanwezig && (!soort || een.soort === soort)).map(({ loper }) => loper.plek),
    /** Direct weg, als niemand het ziet: iedereen, of alleen wie anders een poortje bezet houdt terwijl alles hier stilstaat. */
    stuurWeg: (wie: 'iedereen' | 'bijPoortje') =>
      bezoekers.filter(({ aanwezig, loper }) => aanwezig && (wie === 'iedereen' || loper.poort)).forEach(vertrek),
    /** `anderen` zijn mensen om rekening mee te houden, zoals de speler. */
    stap(sec: number, anderen: readonly Omstander[] = []) {
      drukte.zet([...iedereen.filter(({ aanwezig }) => aanwezig).map(({ loper }) => loper), ...anderen]);
      iedereen.forEach((speler) => beweeg(speler, sec));
      weg.werk();
    },
    /** Vanaf nu zoekt iedereen zijn weg verdeeld over beelden, zodat het beeld nooit hapert. */
    gaRustig: weg.gaRustig,
  };
}

export type Winkelmensen = ReturnType<typeof maakWinkelmensen>;
