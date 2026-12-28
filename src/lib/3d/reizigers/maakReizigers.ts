import { maakToeval, type Toeval } from '@/lib/rekenen/toeval';
import type { Omgeving } from '@/lib/gesprek';
import type { Weer } from '@/services/ov/types';
import { maakDrukte, type Omstander, type Poorten, type RustigeNavigatie } from '../navigatie';
import type { Verkoopplek } from '../omgeving/bijzonder/markt/kramen/verkoopplekken';
import type { Stationswereld } from '../station/typen';
import type { Haltetrein } from '../trein/halte/haltetrein';
import type { Passagier } from '../trein/reizigers/passagier';
import type { Houding, Plaats } from '../wereld/typen';
import { maakPersoneel } from './balie/personeel';
import type { Spraak } from './hulp/medewerker';
import type { Poortwacht } from './hulp/poorthulp';
import type { Fietswacht } from './hulp/politie/politie';
import { maakBeeld, type Beeld } from './beeld';
import { MEESTE, naderend, schatReizigers, type Vertrektijd } from './bezetting';
import { laatGaan } from './gang/aandacht';
import { groepVan } from './gang/gezelschap';
import { maakLeven } from './gang/leven';
import { maakAanvulling, maakInstroom } from './instroom';
import type { Loopwereld } from './gang/lopen';
import { maakStappen } from './plannen';
import { stap as schuif } from './plek/meten';
import { maakPlekken } from './plek/plekken';
import { maakKleerkast, type Kleerkast } from './kleerkast';
import { maakPortier } from './portier';
import { maakPianopubliek, type Muziekopzet } from './publiek/pianopubliek';
import { maakReiziger } from './reiziger';
import { maakRustigPerron } from './rustig/rustigPerron';
import { maakRonde } from './ronde';
import { maakPoortjes } from './gang/poortjes';
import { maakPraat, type Praat, type Tekstbron } from './praat/maakPraat';
import { omgevingAanBalie } from './praat/trein';
import { omgevingVan } from './praat/wie';
import { BUITEN, type Reiziger, type Stadsleven } from './typen';
import { maakBestemmingen } from './trein/bestemming';
import { maakPerrondienst, type Perrondienst, type Perronopzet } from './trein/perrondienst';
import { maakWegwijzer } from './plek/wegwijzer';
import { maakZicht } from './plek/zicht';
import { maakZwartrijders, type Poortalarm, type Zwartproef } from './zwart/maakZwartrijders';

type Station = Pick<
  Stationswereld,
  'plekken' | 'zitplekken' | 'vloeren' | 'liften' | 'openDeur' | 'zetMensen' | 'vloerplekken' | 'poorten' | 'bedienbaar'
  | 'informatie' | 'gemeente' | 'fietswinkel'
>;

export interface Opzet {
  station: Station;
  /** Roep zelf elk beeld `navigatie.werk` aan; daarmee zoeken ook de reizigers hun weg. */
  navigatie: RustigeNavigatie;
  /** Waar de speler begint. */
  ik: Plaats;
  /** Zonder camera telt alles binnen 130 meter als in beeld. */
  camera?: Parameters<typeof maakZicht>[1];
  toeval?: Toeval;
  /** Weinig beweging: mensen staan en zitten er rustig bij, en vervagen als ze in- of uitstappen; niemand loopt. */
  rustig?: boolean;
  nu?: () => number;
  meeste?: number;
  /** De rij voor de poortjes, gedeeld met de speler. */
  poorten?: Poorten;
  /** De treinen langs de perrons; daar stappen mensen in en uit. */
  treinen?: () => readonly Haltetrein[];
  /** Wie er op een stoel zit in de trein waar de speler in is, ook onderweg. */
  passagiers?: () => readonly Passagier[];
  /** Wat de conducteur in de trein van je weet, voor een gesprek. */
  bijDienst?: () => Partial<Omgeving>;
  /** Welk station dit is, voor gesprekken. */
  plaats?: { code: string; naam: string };
  /** De kramen van de weekmarkt; daar staan verkopers achter als het markt is. */
  kramen?: readonly Verkoopplek[];
  /** Wie er buiten door de stad loopt; ook met hen kun je praten. */
  opStraat?: Stadsleven;
  /** Wat mensen zeggen; zonder teksten kun je met niemand praten. */
  teksten?: Tekstbron;
  /** Muren en stoelen, zodat de camera er bij een gesprek niet doorheen gaat. */
  dicht?: (x: number, y: number, z: number) => boolean;
  /** Iemand ging zonder kaart door een poortje; voor het geluid. */
  bijAlarm?: (alarm: Poortalarm) => void;
  /** Jouw kaart en de poortjes: ga je er zonder kaart door, dan komt er iemand naar je toe. */
  poort?: Poortwacht;
  /** De piano in de hal, waar mensen bij blijven staan. */
  muziek?: Muziekopzet;
  /** De fiets van een ander: heb je die, dan komen er twee agenten naar je toe. */
  fiets?: Fietswacht;
  /** Vaker of steeds op dezelfde manier: alleen om het na te kijken. */
  zwart?: Zwartproef;
}

/** In de echte wereld mag hiervan niets ontbreken: zonder treinen stapt er bijvoorbeeld niemand in. */
export type Wereldopzet = Opzet & Required<Pick<Opzet, 'camera' | 'poorten' | 'treinen' | 'plaats' | 'teksten' | 'passagiers'>>;

interface Extra {
  /** Waar de camera staat, voor detail dichtbij. */
  oog?: Plaats;
  /** Andere mensen om rekening mee te houden, zoals in de winkels. */
  anderen?: readonly Houding[];
}

/** Lager dan dit ben je bij de treinen. */
const PERRON_Y = -6;
/** Zoveel plaatsen houden we vrij voor wie er zo uit een trein stapt. */
const VOOR_DE_TREIN = 12;
const KOUD = [10, 11, 0, 1, 2];

const alsOmstander = ({ x, y, z, hoek, snelheid }: Houding): Omstander =>
  ({ plek: { x, y, z }, vx: Math.sin(hoek) * snelheid, vz: -Math.cos(hoek) * snelheid });

/** Waar iemand ruimte inneemt. In een trein is het gangpad smal: wie zit, staat daar niet in de weg. */
const alsLijf = ({ loper, rit, zit, stap }: Reiziger): Omstander =>
  (rit && zit > 0.5 && stap?.zitje ? { plek: stap.zitje, vx: 0, vz: 0 } : loper);

/** Meet hoe hard de speler loopt, zodat mensen op tijd opzij gaan. */
function maakSpelerstand(begin: Plaats) {
  const speler: Omstander = { plek: { ...begin }, vx: 0, vz: 0, straal: 0.35 };
  return {
    speler,
    volg(sec: number, { x, y, z }: Plaats) {
      const { plek } = speler;
      if (sec > 0) [speler.vx, speler.vz] = [(x - plek.x) / sec, (z - plek.z) / sec];
      // Wie net verplaatst is, rende niet.
      if (Math.hypot(speler.vx, speler.vz) > 12) speler.vx = speler.vz = 0;
      speler.plek = { x, y, z };
    },
  };
}

/** Alles wat reizigers nodig hebben om hun weg en een vrije plek te vinden. */
function maakOmgeving(
  { station, navigatie, camera, ik, poorten, rustig = false, zwart: proef, bijAlarm, meeste = MEESTE, ...rest }: Opzet,
  toeval: Toeval, { geefTerug }: Kleerkast,
  perron: () => Perrondienst | null, spraak: () => Spraak | undefined,
) {
  const { speler, volg } = maakSpelerstand(ik);
  const drukte = maakDrukte();
  const zicht = maakZicht(() => speler.plek, camera);
  const wegwijzer = maakWegwijzer(station, navigatie, toeval);
  const plekken = maakPlekken({ station, navigatie, gebiedVan: wegwijzer.gebiedVan, ik: () => speler.plek, toeval });
  const poortjes = maakPoortjes(station, poorten);
  const wereld: Loopwereld = { navigatie, drukte, liften: station.liften, poortjes, wegwijzer, plekken, toeval };
  const ingang = station.plekken.find(({ soort }) => soort === 'ingang');
  const hal = (ingang && wegwijzer.gebiedVan(schuif(ingang, 3))) ?? BUITEN;
  const personeel = maakPersoneel({ nu: Date.now, ...rest, station, wereld, speler, spraak, plekken, aantal: meeste, zicht, rustig });
  const { balie, gemeente } = personeel;
  const kies = maakStappen({ plekken, hal, zicht: zicht.ziet, toeval, balieOpen: balie.open, gemeentestoel: gemeente.stoel });
  const bijWeg = ({ uiterlijk }: Reiziger) => geefTerug(uiterlijk);
  const leven = maakLeven({ wereld, kies, zicht: zicht.ziet, hal, speler, rustig, bijWeg, perron });
  const zwart = maakZwartrijders({
    wereld, zicht: zicht.ziet, speler, proef, bijAlarm, zetAlarm: (poort) => station.poorten?.alarm?.(poort, !rustig),
  });
  return {
    speler, volg, wereld, zicht: { ...zicht, teken: gemeente.teken }, plekken, personeel, kies, leven, zwart, portier: maakPortier(station),
  };
}

/** In een rijdende trein staat het station stil; je praat alleen nog met wie er in de trein zit. */
const maakOnderwegstap = (volg: (sec: number, ik: Plaats) => void, vertrek: () => void, praat?: Praat) => (sec: number, ik: Plaats) => {
  volg(sec, ik);
  vertrek();
  praat?.vertrek();
  praat?.ververs(sec);
};

type Afscheid = Pick<Perronopzet, 'bijWeg' | 'bijAfscheid' | 'overgave'>;

/** Wat er gebeurt als iemand met een trein weggaat. Rijdt de speler mee, dan loopt die persoon daar in hetzelfde beeld verder. */
const maakAfscheid = (praat: Praat | undefined, { weg }: ReturnType<typeof maakLeven>, beeld: Beeld): Afscheid => ({
  bijWeg: weg,
  bijAfscheid: (r) => (praat ? praat.treinIsEr(r) : laatGaan(groepVan(r))),
  overgave: {
    kan: (r) => !praat?.begint(r),
    bijOver(r, passagier) {
      praat?.gaatMee(r, passagier);
      weg(r);
      beeld.zet(r, 0, false);
    },
  },
});

/** Wat er nu klopt voor een gesprek met deze persoon. */
const hierEnNu = (
  { navigatie, station: { plekken }, plaats, bijDienst, opStraat }: Opzet, r: Reiziger,
  nu: { weer: Weer | null; vertrekken: readonly Vertrektijd[]; moment: number },
): Omgeving => (r.balie ? omgevingAanBalie(r.balie.soort, { ...nu, station: plaats })
  : omgevingVan(r, navigatie, { ...nu, plekken, station: plaats, dienst: bijDienst, stadBij: opStraat?.bij }));

/** Wie hier kan rondlopen, en wat die aan kan trekken. */
function maakBezetting(opzet: Opzet, moment: number, meeste: number) {
  const toeval = opzet.toeval ?? maakToeval(moment % 100_000);
  const kleerkast = maakKleerkast(meeste, KOUD.includes(new Date(moment).getMonth()), toeval);
  return { toeval, kleerkast, reizigers: Array.from({ length: meeste }, (_, nr) => maakReiziger(nr)) };
}

/** Mensen op het station die ergens voor komen: binnenlopen, wachten, vertrekken en weer weggaan. */
export function maakReizigers(opzet: Opzet) {
  const { navigatie, rustig = false, nu = Date.now, meeste = MEESTE } = opzet;
  const { toeval, reizigers, kleerkast } = maakBezetting(opzet, nu(), meeste);
  let [vertrekken, gewenst]: [readonly Vertrektijd[], number] = [[], 0];
  let [perron, weer]: [Perrondienst | null, Weer | null] = [null, null];
  const omgeving = maakOmgeving(opzet, toeval, kleerkast, () => perron, () => praat);
  const { speler, volg, wereld, zicht, plekken, personeel, kies, leven, portier } = omgeving;
  const [beeld, doelen] = [maakBeeld([...reizigers, ...personeel.alle], kleerkast), maakBestemmingen(() => vertrekken, nu)];
  const loopRond = maakRonde({ ...omgeving, beeld, naloop: (sec, ik) => personeel.ververs(sec, ik, reizigers, beeld) });
  const instroom = maakInstroom({
    reizigers, plekken, navigatie, zicht: zicht.ziet, toeval, kies, kleerkast, opPerron: () => speler.plek.y < PERRON_Y, rustig,
    sporen: () => vertrekken.map(({ spoor }) => spoor), bijNieuw: beeld.kleed, metTreinen: Boolean(opzet.treinen), ...personeel,
  });
  const aanwezig = () => reizigers.filter((r) => r.aanwezig);
  const tel = () => (gewenst = Math.min(meeste - (opzet.treinen ? VOOR_DE_TREIN : 0), schatReizigers(nu(), vertrekken)));
  const praat = opzet.teksten && maakPraat({
    ...opzet, teksten: opzet.teksten, mensen: aanwezig, speler, toeval, rustig, personeel: personeel.aanwezig, helpt: personeel.helpt,
    omgeving: (r) => hierEnNu(opzet, r, { weer, vertrekken: r.balie ? vertrekken : doelen.treinenVan(r), moment: nu() }),
  });
  if (opzet.treinen) {
    perron = (rustig ? maakRustigPerron : maakPerrondienst)({
      treinen: opzet.treinen, mensen: aanwezig, wereld, kies, zicht: zicht.ziet, toeval, ik: () => speler.plek, ...instroom,
      druk: () => gewenst / meeste, ruimte: () => meeste - aanwezig().length,
      komtZo: (er) => naderend(er, nu(), er.map(({ spoor }) => spoor)) > 0, bestemmingen: doelen,
      ...maakAfscheid(praat, leven, beeld),
    });
  }
  const muziek = maakPianopubliek(opzet.muziek, { mensen: aanwezig, wereld, speler, rustig, minutenTot: doelen.minutenTot, praat });
  const vulAan = maakAanvulling(instroom, leven, toeval, rustig);
  instroom.vul(tel());
  return {
    groep: beeld.groep, praat,
    /** Echte vertrektijden: vlak voor een vertrek is het drukker. */
    zetVertrekken: (nieuw: readonly Vertrektijd[]) => void (vertrekken = nieuw),
    zetWeer: (nieuw: Weer | null) => void (weer = nieuw),
    /** Wie er nu zijn; geef dit door aan anderen die mensen laten lopen. */
    omstanders: (): Omstander[] => [...aanwezig().map(alsLijf), ...personeel.omstanders()],
    personeel: personeel.werkers,
    /** Wie naar je toe komt als je zonder kaart door een poortje ging of een fiets stal, en de stadsgids als die er is. */
    hulp: personeel.hulp, politie: personeel.politie, gids: personeel.gids,
    mensen: (): readonly Reiziger[] => aanwezig(),
    /** Er ging hier een alarm: wie dichtbij is, kijkt op. */
    kijkOm: omgeving.zwart.schrik,
    /** Bij wie er in dit beeld een voet neerkwam, voor hun voetstappen. */
    stappers: (): readonly Reiziger[] => beeld.stappers,
    /** Wie er in of vlak bij een trein is, voor de deuren. */
    bijTreinen: () => perron?.bijTreinen() ?? [],
    /** Hoeveel er zijn, en hoeveel we er rond deze tijd verwachten. */
    aantal: () => ({ nu: aanwezig().length, gewenst }),
    ververs(sec: number, ik: Plaats, { oog = ik, anderen = [] }: Extra = {}) {
      volg(sec, ik);
      zicht.ververs();
      perron?.ververs(sec);
      const er = aanwezig();
      wereld.drukte.zet([...er.map(alsLijf), ...personeel.omstanders(), speler, ...anderen.map(alsOmstander)]);
      muziek?.ververs(sec);
      loopRond(sec, er, ik, oog);
      praat?.ververs(sec);
      portier(sec, er);
      vulAan(sec, aanwezig(), tel);
      beeld.klaar(oog);
    },
    /** Hoeveel mensen er bij de piano luisteren en klappen. */
    publiek: () => muziek?.aantal() ?? null,
    onderweg: maakOnderwegstap(volg, () => [perron?.vertrek(), muziek?.stop()], praat),
    opruimen: beeld.opruimen,
  };
}

export type Reizigers = ReturnType<typeof maakReizigers>;
