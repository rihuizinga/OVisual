import type * as THREE from 'three';
import type { Omgeving } from '@/lib/gesprek';
import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander, RustigeNavigatie } from '../../navigatie';
import type { Bedienbaar, Stand } from '../../wereld/typen';
import { laatGaan } from '../gang/aandacht';
import { groepVan } from '../gang/gezelschap';
import type { Reiziger, Stadsleven } from '../typen';
import { maakBabbels } from './babbels';
import { maakBotsen } from './botsen';
import { maakGesprekken, type Lopend, type Praatstand } from './gesprekken';
import type { Passagier } from '../../trein/reizigers/passagier';
import { maakKreten } from './kreten';
import { maakLader, type Lader, type Tekstbron } from './lader';
import { maakPraatcamera } from './praatcamera';
import { maakDienstpraat } from './dienst';
import { alsReiziger, wordtPassagier } from './treinmensen';
import { kanPraten, kruin, naamVan } from './wie';
import { maakStraatpraat } from './straat';
import { maakMuziekstilte, maakWolkjes, maakWolkmelder, type Wolk } from './wolkje';
import type { Dicht, Zitplaats } from './zitbeeld';
import { draaiZittend, isBuur } from './zittend';

export interface Praatscherm {
  bijGesprek: (stand: Praatstand | null) => void;
  /** Elk beeld dat er iets te lezen is; null als het stil wordt. */
  bijWolk: (wolk: Wolk | null) => void;
  bijBericht: (tekst: string) => void;
}

interface Opzet {
  mensen: () => readonly Reiziger[];
  /** Wie er buiten door de stad loopt. */
  opStraat?: Pick<Stadsleven, 'mensen'>;
  /** Wie er op het station werkt. */
  personeel?: () => readonly Reiziger[];
  /** Wie jou nu aan een kraam helpt: kijk je diegene aan, dan komt het beeld erbij. */
  helpt?: () => Reiziger | null;
  /** Wie er op een stoel zit in de trein waar je in bent. */
  passagiers?: () => readonly Passagier[];
  navigatie: RustigeNavigatie;
  speler: Omstander;
  camera?: THREE.Camera;
  teksten: Tekstbron;
  omgeving: (r: Reiziger) => Omgeving;
  toeval: Toeval;
  rustig: boolean;
  /** Muren en stoelen, voor de camera als je zit. */
  dicht?: Dicht;
}

const [RONDOM_M, BEREIK_M, VOOR_M] = [7, 1.7, 1.1];
const BIJ_LOKET_M = 0.4;
/** Zo dicht bij een loket kom je voor de medewerker. */
const VOOR_LOKET_M = 0.8;
/** Tot hier zit je bij iemand aan de balie. */
const AAN_BALIE_M = 2.3;
/** Wie loopt, spreek je alleen aan als je er echt naar kijkt. */
const KIJKT_AAN = 0.85;
const KIJKT_NAAR = 0.6;
/** Loop je weg, dan gaat de camera weer gewoon achter je hangen. */
const LOOPT_WEG_MS = 0.5;
const DAAR_IS_HIJ = ['Daar is mijn trein. Tot ziens!', 'O, ik moet mee met deze trein. Dag!', 'Mijn trein is er. Fijne dag nog!'];
const DAG = 'Dag! Goede reis.';
const LUKT_NIET = 'Het gesprek laden lukt nu niet. Probeer het zo nog eens.';

const ver = ({ x, z }: Stand, r: Reiziger) => Math.hypot(r.houding.x - x, r.houding.z - z);
/** Hoe recht iemand voor je staat: 1 is precies in je kijkrichting, onder 0 is achter je. */
const voorJe = (r: Reiziger, ik: Stand) =>
  (Math.sin(ik.hoek) * (r.houding.x - ik.x) - Math.cos(ik.hoek) * (r.houding.z - ik.z)) / Math.max(ver(ik, r), 0.1);

/** Iedereen vlak bij je die nu te spreken is, als ding met de knop "Praat". */
function maakAanspreekpunten({ mensen, navigatie }: Pick<Opzet, 'mensen' | 'navigatie'>, praat: (r: Reiziger, zit: boolean) => void) {
  const erBij = (ik: Stand, { x, y, z }: Stand) => Math.hypot(ik.x - x, ik.z - z) < 0.1 && Math.abs(ik.y - y) < 0.5;

  /** Dichtbij blijf je staan waar je staat; anders loop je tot voor iemands gezicht. */
  function sta(r: Reiziger, ik: Stand): Stand {
    const { plek: { x, y, z }, hoek } = r.loper;
    // Niet door het glas heen: je gaat voor het loket staan.
    if (r.balie) return Math.hypot(ik.x - r.balie.loket.x, ik.z - r.balie.loket.z) < BIJ_LOKET_M ? ik : r.balie.loket;
    if (r.passagier) return ver(ik, r) < BEREIK_M ? ik : { x, y, z, hoek: Math.atan2(r.houding.x - x, z - r.houding.z) };
    const kan = navigatie.stap(ik, x - ik.x, z - ik.z, 0.1);
    if (ver(ik, r) < BEREIK_M && erBij({ ...kan, hoek }, { x, y, z, hoek })) return ik;
    return { ...navigatie.stap({ x, y, z }, Math.sin(hoek) * VOOR_M, -Math.cos(hoek) * VOOR_M), hoek: hoek + Math.PI };
  }

  function isTeSpreken(r: Reiziger, ik: Stand, tik: boolean): boolean {
    const weg = ver(ik, r);
    // Onderweg heeft de gids niets te vertellen.
    if (r.dienst === 'gids' && !r.taak) return false;
    if ((!tik && weg > RONDOM_M) || Math.abs(r.houding.y - ik.y) > 1.5 || r.aandacht || !kanPraten(r, navigatie)) return false;
    if (tik || r.fase === 'is er') return true;
    return weg < BEREIK_M && voorJe(r, ik) > KIJKT_AAN;
  }

  /** Op een stoel voor de balie zit je tegenover de medewerker. */
  const zitAanBalie = (r: Reiziger, ik: Stand) =>
    r.zit === 1 && r.balie !== undefined && ver(ik, r) < AAN_BALIE_M && voorJe(r, ik) > KIJKT_AAN;
  const isBuurman = (r: Reiziger, ik: Stand) =>
    !r.aandacht && (zitAanBalie(r, ik) || (r.fase === 'is er' && isBuur(ik, r))) && kanPraten(r, navigatie);

  return (ik: Stand, zit: boolean, tik = false): Bedienbaar[] => mensen().filter((r) => zit ? isBuurman(r, ik) : isTeSpreken(r, ik, tik)).map((r) => ({
    id: `reiziger-${r.wie}`,
    naam: naamVan(r),
    plek: () => ({ ...kruin(r), y: kruin(r).y - 0.35 }),
    // Zit je, dan sta je er niet voor op.
    ...(zit ? { zittend: true as const } : { sta: () => sta(r, ik) }),
    // Over een balie heen praat je van iets verder weg.
    bereik: r.balie ? Math.max(BEREIK_M, ver(r.balie.loket, r) + BIJ_LOKET_M) : BEREIK_M,
    samen: 'mens' as const,
    // Overal zijn stoelen; kijk je naar iemand, dan gaat praten voor.
    // Sta je voor een loket, dan kom je voor de medewerker, ook als er iemand naast je staat.
    // Bij een kraam gaat kopen voor; praten is daar de tweede knop.
    ...(r.balie && r.dienst !== 'markt' && { eerst: () => Math.hypot(ik.x - r.balie!.loket.x, ik.z - r.balie!.loket.z) < VOOR_LOKET_M }),
    // De gids met een verhaal gaat voor alles, ook voor een fiets die toevallig dichterbij staat.
    ...(r.taak && { eerst: () => true, altijd: true as const }),
    ...(r.passagier && { eerst: () => ver(ik, r) < BEREIK_M && voorJe(r, ik) > KIJKT_NAAR }),
    handelingen: () => [{ id: 'praat', naam: 'Praat', gebaar: 'praten' as const, doe: () => praat(r, zit) }],
  }));
}

interface Aansprekers extends Pick<Opzet, 'speler'> {
  lader: Lader;
  wolkjes: ReturnType<typeof maakWolkjes>;
  gesprekken: ReturnType<typeof maakGesprekken>;
  bijFout: () => void;
}

/** Spreekt iemand aan; het gesprek begint zodra de verhalen geladen zijn. */
function maakAanspreker({ lader, wolkjes, gesprekken, speler, bijFout }: Aansprekers) {
  let gevraagd: Reiziger | null = null;
  function spreekAan(r: Reiziger, zit: boolean, alleen?: readonly string[]) {
    const { wie } = r;
    gevraagd = r;
    wolkjes.stil();
    r.aandacht = { voor: speler.plek, gebaar: 'luisteren', gezicht: 'neutraal' };
    lader.lang().then(
      (verhalen) => {
        gevraagd = null;
        if (r.wie === wie) gesprekken.spreekAan(r, speler.plek, alleen ? verhalen.filter(({ id }) => alleen.includes(id)) : verhalen, zit);
      },
      () => {
        gevraagd = null;
        laatGaan(groepVan(r));
        bijFout();
      },
    );
  }
  /** Wie je net aansprak, terwijl de verhalen nog laden. */
  return { gevraagd: () => gevraagd, met: () => gevraagd ?? gesprekken.met(), spreekAan };
}

/** De trein neemt mensen van het station mee. */
const maakOverstap = ({ met, wissel, breekAf }: ReturnType<typeof maakGesprekken>, gevraagd: () => Reiziger | null, toeval: Toeval) => ({
  /** De trein van deze persoon is er. Een gesprek met jou houdt dan op. */
  treinIsEr(r: Reiziger) {
    if (met() === r) breekAf(DAAR_IS_HIJ[Math.floor(toeval() * DAAR_IS_HIJ.length)]!);
    laatGaan(groepVan(r));
  },
  /** Wordt iemand net aangesproken? Dan verandert er even niets. */
  begint: (r: Reiziger) => gevraagd() === r,
  /** Dezelfde persoon hoort nu bij de trein; een gesprek loopt gewoon door. */
  gaatMee(r: Reiziger, passagier: Passagier) {
    const nieuw = wordtPassagier(r, passagier);
    if (met() === r) wissel(nieuw);
    r.aandacht = null;
  },
});

/** Wat anderen om je heen zeggen, zolang jij met niemand praat. */
function maakOmgevingspraat(
  { wolkjes, toeval, speler, omgeving, lader }: Pick<Opzet, 'toeval' | 'speler' | 'omgeving'> & Pick<Aansprekers, 'wolkjes' | 'lader'>,
) {
  const [babbels, botsen, kreten] = [maakBabbels(wolkjes, toeval), maakBotsen(wolkjes, toeval), maakKreten(wolkjes, toeval, lader.kreten)];
  return (sec: number, er: readonly Reiziger[], staf: readonly Reiziger[], inGesprek: boolean) => {
    const kort = lader.kort();
    if (inGesprek) return babbels.stop();
    if (!babbels.bezig()) kreten(sec, staf, speler.plek);
    if (!kort) return;
    botsen(sec, er, speler, kort.botszinnen);
    if (!wolkjes.voorJou() && (babbels.bezig() || !wolkjes.bezig())) babbels.ververs(sec, er, speler.plek, kort, omgeving);
  };
}

/** Wie er zijn. Rijd je weg, dan blijft iedereen van het station en de stad achter. */
function maakAanwezigen(
  { mensen, opStraat, personeel = () => [], passagiers = () => [] }: Pick<Opzet, 'mensen' | 'opStraat' | 'personeel' | 'passagiers'>,
  onderweg: () => boolean,
) {
  const opStation = () => (onderweg() ? [] : mensen());
  const staf = () => (onderweg() ? [] : personeel());
  const inDeStad = () => (onderweg() ? [] : opStraat?.mensen() ?? []);
  const aanspreekbaar = () => [...opStation(), ...inDeStad(), ...staf(), ...passagiers().map(alsReiziger)];
  return { opStation, staf, inDeStad, aanspreekbaar };
}

/** Losse zinnen, buiten een gesprek om. */
const maakRoepen = (wolkjes: ReturnType<typeof maakWolkjes>, met: () => Reiziger | null) => ({
  /** Iemand komt naar je toe en spreekt jou aan. */
  zegJou: (r: Reiziger, tekst: string) => void wolkjes.zeg(r, tekst, true),
  /** Iemand roept iets korts, zoals een compliment. Praat er al iemand, dan zwijgt die. */
  roep(r: Reiziger, tekst: string, voorJou: boolean) {
    if (!met() && !wolkjes.bezig()) wolkjes.zeg(r, tekst, voorJou);
  },
});

/** Praten met reizigers, en horen wat er om je heen gezegd wordt. */
export function maakPraat({
  helpt = () => null, navigatie, speler, camera, teksten, omgeving, toeval, rustig, dicht, ...wie
}: Opzet) {
  let scherm: Praatscherm | null = null;
  let onderweg = false;
  const [lader, wolkjes] = [maakLader(teksten), maakWolkjes(camera)];
  const { opStation, staf, inDeStad, aanspreekbaar } = maakAanwezigen(wie, () => onderweg);
  const gesprekken = maakGesprekken({ wolkjes, omgeving, toeval, meld: (stand) => scherm?.bijGesprek(stand) });
  const hoor = maakOmgevingspraat({ wolkjes, toeval, speler, omgeving, lader });
  const opStraatpraat = maakStraatpraat(wolkjes, toeval, teksten.laadStadszinnen);
  const beeld = camera && maakPraatcamera(camera, navigatie, rustig, dicht ?? (() => false));
  const { gevraagd, met, spreekAan } = maakAanspreker({ lader, wolkjes, gesprekken, speler, bijFout: () => scherm?.bijBericht(LUKT_NIET) });
  const [muziek, meldWolk] = [maakMuziekstilte(wolkjes, met), maakWolkmelder(wolkjes)];
  const dienst = maakDienstpraat({ zeg: wolkjes.zeg, spreekAan, met, breekAf: gesprekken.breekAf });
  const punten = maakAanspreekpunten({ mensen: aanspreekbaar, navigatie }, spreekAan);

  return {
    /** Voor het geluid: elke zin die iemand zegt. */
    bijZeg: wolkjes.bijZeg,
    ...maakRoepen(wolkjes, met),
    zetMuziek: muziek.zet,
    kijkNaar: dienst.kijkNaar,
    zetScherm: (nieuw: Praatscherm) => void (scherm = nieuw),
    /** Wie je hier kunt aanspreken; als je zit alleen je buren. */
    dingen(ik: Stand, zit = false, tik = false) {
      const bij = punten(ik, zit, tik);
      // Vast laden, zodat iemand meteen antwoord geeft.
      if (bij.length > 0) lader.lang().catch(() => {});
      return bij;
    },
    /** Voor wie in de trein werkt. */
    dienst: dienst.wereld,
    antwoord: gesprekken.antwoord,
    stop: gesprekken.stop,
    ...maakOverstap(gesprekken, gevraagd, toeval),
    /** Met wie je nu praat. */
    met: gesprekken.met,
    /** Zover draai jij je hoofd en bovenlijf als je zit te praten. */
    blik(ik: Stand): number | undefined {
      const r = met() ?? dienst.kijkt();
      return r ? draaiZittend(ik, r.houding) : undefined;
    },
    /** Kijk je tijdens dit gesprek door je eigen ogen? */
    eigenOgen: () => beeld?.eigenOgen() ?? false,
    /** Schuift het beeld naast je schouder; roep dit na de gewone camera aan. */
    kader(sec: number, ik: Stand, zit: Zitplaats | null = null) {
      const aanKraam = helpt();
      const klant = aanKraam && voorJe(aanKraam, ik) > KIJKT_NAAR ? aanKraam : null;
      const blijft = (zit && !zit.staat) || Math.hypot(speler.vx, speler.vz) < LOOPT_WEG_MS;
      beeld?.ververs(sec, ik, blijft ? gesprekken.met() ?? dienst.kijkt() ?? klant : null, zit);
    },
    /** Je rijdt het station uit: wie daar achterblijft, praat niet verder. Met wie in de trein zit wel. */
    vertrek() {
      if (!onderweg && gesprekken.met()?.passagier === undefined) gesprekken.breekAf(DAG);
      onderweg = true;
    },
    geefDoor: gesprekken.geefDoor,
    /** Op het volgende station praat je gewoon verder met wie er in de trein bij je zit. */
    neemOver(lopend: Lopend | null) {
      gesprekken.neemOver(lopend);
      if (lopend) beeld?.meteen();
    },
    ververs(sec: number) {
      gesprekken.ververs(sec, speler.plek);
      const stil = met() !== null || muziek.speelt();
      hoor(sec, opStation(), staf(), stil);
      if (!stil) opStraatpraat(sec, inDeStad(), speler);
      meldWolk(sec, scherm);
    },
  };
}

export type Praat = ReturnType<typeof maakPraat>;
export type { Praatstand, Tekstbron, Wolk };
