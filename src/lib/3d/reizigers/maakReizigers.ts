import { maakToeval, type Toeval } from '@/lib/rekenen/toeval';
import type { Weer } from '@/services/ov/types';
import { maakDrukte, type Omstander, type Poorten, type RustigeNavigatie } from '../navigatie';
import type { Stationswereld } from '../station/typen';
import type { Houding, Plaats } from '../wereld/typen';
import { maakBeeld } from './beeld';
import { MEESTE, schatReizigers, type Vertrektijd } from './bezetting';
import { groepVan } from './gang/gezelschap';
import { maakLeven } from './gang/leven';
import { maakAanvulling, maakInstroom } from './instroom';
import { blijfErbuiten } from './gang/losmaken';
import { werkHoudingBij, type Loopwereld } from './gang/lopen';
import { maakStappen } from './plannen';
import { stap as schuif } from './plek/meten';
import { maakPlekken } from './plek/plekken';
import { maakKleerkast, type Kleerkast } from './kleerkast';
import { maakPortier } from './portier';
import { maakReiziger } from './reiziger';
import { houdAfstand } from './gang/ruimte';
import { maakPoortjes } from './gang/poortjes';
import { maakPraat, type Tekstbron } from './praat/maakPraat';
import { omgevingVan } from './praat/wie';
import { BUITEN, type Reiziger } from './typen';
import { maakWegwijzer } from './plek/wegwijzer';
import { maakZicht, opZelfdeLaag } from './plek/zicht';

type Station = Pick<
  Stationswereld, 'plekken' | 'zitplekken' | 'vloeren' | 'liften' | 'openDeur' | 'vloerplekken' | 'poorten' | 'bedienbaar'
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
  /** Weinig beweging: mensen staan en zitten er rustig bij, maar lopen niet rond. */
  rustig?: boolean;
  nu?: () => number;
  meeste?: number;
  /** De rij voor de poortjes, gedeeld met de speler. */
  poorten?: Poorten;
  /** Welk station dit is, voor gesprekken. */
  plaats?: { code: string; naam: string };
  /** Wat mensen zeggen; zonder teksten kun je met niemand praten. */
  teksten?: Tekstbron;
}

interface Extra {
  /** Waar de camera staat, voor detail dichtbij. */
  oog?: Plaats;
  /** Andere mensen om rekening mee te houden, zoals in de winkels. */
  anderen?: readonly Houding[];
}

/** Dichtbij beweegt iedereen elk beeld; verder weg om de vier beelden. */
const [DICHTBIJ_M, OM_DE] = [32, 4];
/** Lager dan dit ben je bij de treinen. */
const PERRON_Y = -6;
const KOUD = [10, 11, 0, 1, 2];

const alsOmstander = ({ x, y, z, hoek, snelheid }: Houding): Omstander =>
  ({ plek: { x, y, z }, vx: Math.sin(hoek) * snelheid, vz: -Math.cos(hoek) * snelheid });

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

/** Verdeelt het werk: geeft wie dit beeld aan de beurt is. */
function maakBeurten() {
  let telling = 0;
  return (er: readonly Reiziger[], sec: number, ik: Plaats): Reiziger[] => {
    telling = (telling + 1) % OM_DE;
    return er.filter((r) => {
      r.achterstand += sec;
      const { nr, loper: { plek } } = groepVan(r)[0]!;
      return nr % OM_DE === telling || (opZelfdeLaag(ik, plek) && Math.hypot(plek.x - ik.x, plek.z - ik.z) < DICHTBIJ_M);
    });
  };
}

/** Alles wat reizigers nodig hebben om hun weg en een vrije plek te vinden. */
function maakOmgeving({ station, navigatie, camera, ik, poorten, rustig = false }: Opzet, toeval: Toeval, { geefTerug }: Kleerkast) {
  const { speler, volg } = maakSpelerstand(ik);
  const drukte = maakDrukte();
  const zicht = maakZicht(() => speler.plek, camera);
  const wegwijzer = maakWegwijzer(station, navigatie, toeval);
  const plekken = maakPlekken({ station, navigatie, gebiedVan: wegwijzer.gebiedVan, ik: () => speler.plek, toeval });
  const poortjes = maakPoortjes(station, poorten);
  const wereld: Loopwereld = { navigatie, drukte, liften: station.liften, poortjes, wegwijzer, plekken, toeval };
  const ingang = station.plekken.find(({ soort }) => soort === 'ingang');
  const hal = (ingang && wegwijzer.gebiedVan(schuif(ingang, 3))) ?? BUITEN;
  const kies = maakStappen({ plekken, hal, zicht: zicht.ziet, toeval });
  const leven = maakLeven({ wereld, kies, zicht: zicht.ziet, hal, speler, rustig, bijWeg: ({ uiterlijk }) => geefTerug(uiterlijk) });
  return { speler, volg, wereld, zicht, plekken, kies, leven, portier: maakPortier(station) };
}

/** Mensen op het station die ergens voor komen: binnenlopen, wachten, vertrekken en weer weggaan. */
export function maakReizigers(opzet: Opzet) {
  const { navigatie, rustig = false, nu = Date.now, meeste = MEESTE } = opzet;
  const toeval = opzet.toeval ?? maakToeval(nu() % 100_000);
  const reizigers = Array.from({ length: meeste }, (_, nr) => maakReiziger(nr));
  const kleerkast = maakKleerkast(meeste, KOUD.includes(new Date(nu()).getMonth()), toeval);
  const beeld = maakBeeld(reizigers, kleerkast);
  const { speler, volg, wereld, zicht, plekken, kies, leven, portier } = maakOmgeving(opzet, toeval, kleerkast);
  let vertrekken: readonly Vertrektijd[] = [];
  let gewenst = 0;
  let weer: Weer | null = null;
  const kiesBeurten = maakBeurten();
  const instroom = maakInstroom({
    reizigers, plekken, navigatie, zicht: zicht.ziet, toeval, kies, kleerkast,
    opPerron: () => speler.plek.y < PERRON_Y,
    sporen: () => vertrekken.map(({ spoor }) => spoor), bijNieuw: beeld.kleed,
  });
  const aanwezig = () => reizigers.filter((r) => r.aanwezig);
  const tel = () => (gewenst = Math.min(meeste, schatReizigers(nu(), vertrekken)));

  const praat = opzet.teksten && maakPraat({
    mensen: aanwezig, navigatie, speler, camera: opzet.camera, teksten: opzet.teksten, toeval, rustig,
    omgeving: (r) => omgevingVan(r, navigatie, { station: opzet.plaats, weer, vertrekken, moment: nu() }),
  });
  const vulAan = maakAanvulling(instroom, leven, toeval);
  instroom.vul(tel());

  return {
    groep: beeld.groep,
    /** Echte vertrektijden: vlak voor een vertrek is het drukker. */
    zetVertrekken: (nieuw: readonly Vertrektijd[]) => void (vertrekken = nieuw),
    zetWeer: (nieuw: Weer | null) => void (weer = nieuw),
    /** Aanspreken, antwoorden en meeluisteren. */
    praat,
    /** Wie er nu zijn; geef dit door aan anderen die mensen laten lopen. */
    omstanders: (): Omstander[] => aanwezig().map(({ loper }) => loper),
    mensen: (): readonly Reiziger[] => aanwezig(),
    /** Bij wie er in dit beeld een voet neerkwam, voor hun voetstappen. */
    stappers: (): readonly Reiziger[] => beeld.stappers,
    /** Hoeveel er zijn, en hoeveel we er rond deze tijd verwachten. */
    aantal: () => ({ nu: aanwezig().length, gewenst }),
    ververs(sec: number, ik: Plaats, { oog = ik, anderen = [] }: Extra = {}) {
      volg(sec, ik);
      zicht.ververs();
      const er = aanwezig();
      wereld.drukte.zet([...er.map(({ loper }) => loper), speler, ...anderen.map(alsOmstander)]);
      const aanZet = kiesBeurten(er, sec, ik);
      const van = aanZet.map(({ loper }) => loper.plek);
      for (const r of aanZet) leven.leef(r, r.achterstand);
      // Twee keer: wie voor de een opzij gaat, kan zo weer tegen een ander aan staan.
      for (let keer = 0; keer < 2; keer++) for (const r of aanZet) if (r.aanwezig) houdAfstand(r, wereld.drukte, speler, navigatie);
      aanZet.forEach((r, i) => {
        blijfErbuiten(r.loper, van[i]!, navigatie);
        if (r.aanwezig) werkHoudingBij(r, van[i]!, r.achterstand, wereld);
        [r.stapSec, r.achterstand] = [r.achterstand, 0];
      });
      beeld.stappers.length = 0;
      for (const r of er) {
        beeld.zet(r, r.stapSec, zicht.teken(r.houding));
        r.stapSec = 0;
      }
      praat?.ververs(sec);
      portier(sec, er);
      if (!rustig) vulAan(sec, aanwezig(), tel);
      beeld.klaar(oog);
    },
    opruimen: beeld.opruimen,
  };
}

export type Reizigers = ReturnType<typeof maakReizigers>;
