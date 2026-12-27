import type * as THREE from 'three';
import { maakToeval, type Toeval } from '@/lib/rekenen/toeval';
import type { Weer } from '@/services/ov/types';
import { maakDrukte, type Omstander, type RustigeNavigatie } from '../navigatie';
import type { Straathoogte } from '../omgeving/straat/hoogte/straathoogte';
import { maakBeeld, type Beeld } from '../reizigers/beeld';
import { werkHoudingBij } from '../reizigers/gang/lopen';
import { houdAfstand } from '../reizigers/gang/ruimte';
import { maakKleerkast } from '../reizigers/kleerkast';
import { maakInDeWeg } from '../reizigers/plek/inDeWeg';
import { maakZicht } from '../reizigers/plek/zicht';
import { maakReiziger } from '../reizigers/reiziger';
import { maakBeurten } from '../reizigers/ronde';
import type { Reiziger } from '../reizigers/typen';
import type { Houding, Plaats, Zitplek } from '../wereld/typen';
import { maakPlekkeuze, zitErEenMuurTussen } from './plekkeuze';
import { maakGezelschap, type Gezelschap } from './gezelschap';
import { maakAanvulling, maakZoekrij } from './aanvulling';
import { maakRoerloos } from './roerloos';
import { BUURT_M, MEESTE, SAMEN, schatVoetgangers } from './schatting';
import { maakStoepkaart } from './stoepkaart';
import { maakWandelaars, type Wandelaars } from './wandelaars';
import { maakWandelzoeker } from './wandelroute';
import { maakZitters } from './zitters';

/** Zoveel milliseconden per beeld zoeken we wegen; meer zou je merken. */
const WERK_MS = 1;
/** Bomen en bankjes staan er even later dan de straat; pas daarna lezen we waar je kunt lopen. */
const NA_STRAAT_S = 4;
const TEL_S = 3;
/** Lager dan dit ben je bij de treinen en zie je de straat niet. */
const DIEP_M = -3;
const KOUD = [10, 11, 0, 1, 2];
const GEEN_POORT = { lezer: () => undefined };

export interface Voetgangersopzet {
  navigatie: RustigeNavigatie;
  /** Hoe hoog de straat ergens ligt. */
  grond: Straathoogte;
  /** Ligt de echte straat er al? */
  ligt: () => boolean;
  /** Muren van gebouwen: daarachter mag iemand verschijnen. */
  dicht: (x: number, y: number, z: number) => boolean;
  camera?: THREE.Camera;
  /** Is het hier een plek waar het overdag druk is, zoals de Markt? */
  isDruk: (plek: Plaats) => boolean;
  /** Banken en randen vlak bij een plek, om op te zitten. */
  zitplekken?: (bij: Plaats) => readonly Zitplek[];
  /** Weinig beweging: dan staan en zitten mensen stil, en loopt er niemand. */
  rustig: boolean;
  toeval?: Toeval;
  nu?: () => number;
  meeste?: number;
}

interface Omgeving {
  oog: Plaats;
  /** Reizigers en andere mensen, om niet doorheen te lopen. */
  mensen: readonly Houding[];
  verkeer: readonly Houding[];
}

interface Straatleven {
  navigatie: RustigeNavigatie;
  speler: Omstander;
  gezelschap: Gezelschap;
  /** Hoeveel tijd er voor iemand voorbijgaat; bij weinig beweging meestal geen. */
  duur: (r: Reiziger, sec: number) => number;
}

const alsOmstander = ({ x, y, z, hoek, snelheid }: Houding, straal?: number): Omstander =>
  ({ plek: { x, y, z }, vx: Math.sin(hoek) * snelheid, vz: -Math.cos(hoek) * snelheid, straal });

const telBij = ({ x, z }: Plaats, mensen: readonly Plaats[]) =>
  mensen.filter((een) => Math.hypot(een.x - x, een.z - z) < BUURT_M).length;

/** Iedereen die aan de beurt is een stukje verder, zonder in een ander of in jou te staan. */
function loop(aanZet: readonly Reiziger[], { leef }: Wandelaars, { navigatie, gezelschap, speler, duur }: Straatleven) {
  for (const r of aanZet) {
    const van = r.loper.plek;
    leef(r, r.achterstand);
    houdAfstand(r, gezelschap.drukteVoor(r), speler, navigatie);
    // Niemand stapt of belandt door een duw in het station.
    if (navigatie.vloerBij(r.loper.plek)?.soort !== 'straat') r.loper.plek = van;
    werkHoudingBij(r, van, r.achterstand, { navigatie, poortjes: GEEN_POORT });
    [r.stapSec, r.achterstand] = [duur(r, r.achterstand), 0];
  }
}

interface Beeldwerk {
  beeld: Beeld;
  gezelschap: Gezelschap;
  /** Staat iemand voor de camera, of buiten beeld? */
  zie: (r: Reiziger) => boolean;
}

/** Tekent iedereen, met wat ze bij zich hebben. */
function teken(er: readonly Reiziger[], sec: number, oog: Plaats, { beeld, gezelschap, zie }: Beeldwerk) {
  for (const r of er) {
    const zichtbaar = zie(r);
    gezelschap.houdVast(r);
    beeld.zet(r, r.stapSec, zichtbaar);
    gezelschap.zet(r, r.stapSec, zichtbaar);
    r.stapSec = 0;
  }
  beeld.klaar(oog);
  gezelschap.klaar(sec, er, oog);
}

/** Iedereen die mee kan doen, met kleren die bij de maand passen. */
function maakMensen(aantal: number, maand: number, toeval: Toeval) {
  const mensen = Array.from({ length: aantal }, (_, nr) => maakReiziger(nr));
  const kleerkast = maakKleerkast(aantal, KOUD.includes(maand), toeval);
  return { mensen, kleerkast, beeld: maakBeeld(mensen, kleerkast, { zuinig: true }) };
}

/** Voetgangers in de stad: ze lopen over de stoep ergens heen, in een kring om je heen, en komen en gaan alleen waar je het niet ziet. */
export function maakVoetgangers(opzet: Voetgangersopzet) {
  const { navigatie, grond, ligt, dicht, camera, isDruk, rustig, nu = Date.now, meeste = MEESTE } = opzet;
  const toeval = opzet.toeval ?? maakToeval(nu() % 99_991);
  const { mensen, kleerkast, beeld } = maakMensen(meeste, new Date(nu()).getMonth(), toeval);
  const speler: Omstander = { plek: { x: 0, y: 0, z: 0 }, vx: 0, vz: 0, straal: 0.35 };
  let [oog, verkeer, kijkhoek]: [Plaats, readonly Houding[], number] = [speler.plek, [], 0];
  const zicht = maakZicht(() => speler.plek, camera);
  const drukte = maakDrukte();
  const kaart = maakStoepkaart(navigatie, grond);
  const zoeker = maakZoekrij(maakWandelzoeker(kaart));
  const gezelschap = maakGezelschap({ aantal: meeste, beeld, drukte, toeval, vrij: kaart.isStraat });
  const zitters = maakZitters({ navigatie, zitplekken: opzet.zitplekken ?? (() => []), toeval });
  const wandelaars = maakWandelaars({ ...opzet, kaart, drukteVoor: gezelschap.drukteVoor, toeval, verkeer: () => verkeer, zitters });
  const [kiesBeurten, inDeWeg] = [maakBeurten(), maakInDeWeg()];
  const straatleven: Straatleven = { navigatie, gezelschap, speler, duur: rustig ? maakRoerloos(meeste) : (_, sec) => sec };
  let [weer, gewenst, telOver, wacht]: [Weer | null, number, number, number] = [null, 0, 0, NA_STRAAT_S];

  const aanwezig = () => mensen.filter((r) => r.aanwezig);
  const ongezien = (plek: Plaats) => !zicht.ziet(plek) || zitErEenMuurTussen(dicht, oog, plek);
  const keuze = maakPlekkeuze(kaart, toeval, () => kijkhoek);
  const vulAan = maakAanvulling({
    mensen, kleerkast, beeld, gezelschap, keuze, zoeker, wandelaars, speler, ongezien, toeval, zitters, rustig,
  });

  function volg(sec: number, ik: Houding, omgeving: Omgeving) {
    Object.assign(speler, alsOmstander(ik, speler.straal));
    ({ oog, verkeer } = omgeving);
    kijkhoek = ik.hoek;
    zicht.ververs();
    kaart.ververs(sec);
    if ((telOver -= sec) > 0) return;
    telOver = TEL_S;
    gewenst = Math.max(0, Math.min(meeste, SAMEN - telBij(ik, omgeving.mensen), schatVoetgangers(nu(), weer, isDruk(speler.plek))));
  }

  beeld.groep.add(gezelschap.groep);
  return {
    groep: beeld.groep,
    mensen: (): readonly Reiziger[] => aanwezig(),
    /** Bij wie er in dit beeld een voet neerkwam. */
    stappers: (): readonly Reiziger[] => beeld.stappers,
    /** Waar er in dit beeld een hond begon te blaffen. */
    geblaft: gezelschap.geblaft,
    zetWeer: (nieuw: Weer | null) => void (weer = nieuw),
    aantal: () => ({ nu: aanwezig().length, gewenst }),
    ververs(sec: number, ik: Houding, omgeving: Omgeving) {
      beeld.stappers.length = 0;
      beeld.groep.visible = ik.y - grond(ik.x, ik.z) > DIEP_M;
      if (!ligt() || (wacht -= sec) > 0 || !beeld.groep.visible) return;
      volg(sec, ik, omgeving);
      vulAan(aanwezig(), gewenst);
      zoeker.werk(WERK_MS);
      const er = aanwezig();
      const anderen = [...omgeving.mensen.map((een) => alsOmstander(een)), ...verkeer.map((een) => alsOmstander(een, 0.7))];
      drukte.zet([...er.map(({ loper }) => loper), ...gezelschap.omstanders(er), speler, ...anderen]);
      loop(kiesBeurten(er, sec, speler.plek), wandelaars, straatleven);
      const zie = (r: Reiziger) => !(r.inDeWeg = inDeWeg(r, sec, oog, speler.plek)) && zicht.teken(r.houding);
      teken(er, rustig ? 0 : sec, oog, { beeld, gezelschap, zie });
    },
    opruimen() {
      gezelschap.opruimen();
      beeld.opruimen();
    },
  };
}

export type Voetgangers = ReturnType<typeof maakVoetgangers>;
