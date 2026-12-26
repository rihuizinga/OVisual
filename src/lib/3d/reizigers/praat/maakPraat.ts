import type * as THREE from 'three';
import type { Gesprek, LosseZin, Omgeving, Uitwisseling } from '@/lib/gesprek';
import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander, RustigeNavigatie } from '../../navigatie';
import type { Bedienbaar, Stand } from '../../wereld/typen';
import { laatGaan } from '../gang/aandacht';
import { groepVan } from '../gang/gezelschap';
import type { Reiziger } from '../typen';
import { maakBabbels } from './babbels';
import { maakBotsen } from './botsen';
import { maakGesprekken, type Botszinnen, type Praatstand } from './gesprekken';
import { maakPraatcamera } from './praatcamera';
import { kanPraten, kruin, naamVan } from './wie';
import { maakWolkjes, type Wolk } from './wolkje';

/** Waar de teksten vandaan komen; we laden ze pas als je iemand tegenkomt. */
export interface Tekstbron {
  laadGesprekken: () => Promise<readonly Gesprek[]>;
  laadUitwisselingen: () => Promise<readonly Uitwisseling[]>;
  laadLosseZinnen: () => Promise<readonly LosseZin[]>;
  laadBotszinnen: () => Promise<Botszinnen>;
}

export interface Praatscherm {
  bijGesprek: (stand: Praatstand | null) => void;
  /** Elk beeld dat er iets te lezen is; null als het stil wordt. */
  bijWolk: (wolk: Wolk | null) => void;
  bijBericht: (tekst: string) => void;
}

interface Opzet {
  mensen: () => readonly Reiziger[];
  navigatie: RustigeNavigatie;
  speler: Omstander;
  camera?: THREE.Camera;
  teksten: Tekstbron;
  omgeving: (r: Reiziger) => Omgeving;
  toeval: Toeval;
  rustig: boolean;
}

const [RONDOM_M, BEREIK_M, VOOR_M] = [7, 1.7, 1.1];
/** Wie loopt, spreek je alleen aan als je er echt naar kijkt. */
const KIJKT_AAN = 0.85;
/** Loop je weg, dan gaat de camera weer gewoon achter je hangen. */
const LOOPT_WEG_MS = 0.5;
const DAAR_IS_HIJ = ['Daar is mijn trein. Tot ziens!', 'O, ik moet mee met deze trein. Dag!', 'Mijn trein is er. Fijne dag nog!'];
const LUKT_NIET = 'Het gesprek laden lukt nu niet. Probeer het zo nog eens.';

/** Laadt alles één keer; lukt dat niet, dan mag het later nog een keer. */
function maakLader(bron: Tekstbron) {
  let kort: { uitwisselingen: readonly Uitwisseling[]; losseZinnen: readonly LosseZin[]; botszinnen: Botszinnen } | null = null;
  let kortBezig = false;
  let lang: Promise<readonly Gesprek[]> | null = null;
  return {
    kort() {
      if (!kort && !kortBezig) {
        kortBezig = true;
        void Promise.all([bron.laadUitwisselingen(), bron.laadLosseZinnen(), bron.laadBotszinnen()])
          .then(([uitwisselingen, losseZinnen, botszinnen]) => void (kort = { uitwisselingen, losseZinnen, botszinnen }))
          // Zonder deze zinnen is het alleen wat stiller; na een nieuwe start proberen we het weer.
          .catch(() => {});
      }
      return kort;
    },
    lang: () => (lang ??= bron.laadGesprekken().catch((fout: unknown) => {
      lang = null;
      throw fout;
    })),
  };
}

/** Iedereen vlak bij je die nu te spreken is, als ding met de knop "Praat". */
function maakAanspreekpunten({ mensen, navigatie }: Pick<Opzet, 'mensen' | 'navigatie'>, praat: (r: Reiziger) => void) {
  const ver = ({ x, z }: Stand, r: Reiziger) => Math.hypot(r.houding.x - x, r.houding.z - z);
  const erBij = (ik: Stand, { x, y, z }: Stand) => Math.hypot(ik.x - x, ik.z - z) < 0.1 && Math.abs(ik.y - y) < 0.5;

  /** Dichtbij blijf je staan waar je staat; anders loop je tot voor iemands gezicht. */
  function sta(r: Reiziger, ik: Stand): Stand {
    const { plek: { x, y, z }, hoek } = r.loper;
    const kan = navigatie.stap(ik, x - ik.x, z - ik.z, 0.1);
    if (ver(ik, r) < BEREIK_M && erBij({ ...kan, hoek }, { x, y, z, hoek })) return ik;
    return { ...navigatie.stap({ x, y, z }, Math.sin(hoek) * VOOR_M, -Math.cos(hoek) * VOOR_M), hoek: hoek + Math.PI };
  }

  function isTeSpreken(r: Reiziger, ik: Stand): boolean {
    const weg = ver(ik, r);
    if (weg > RONDOM_M || Math.abs(r.houding.y - ik.y) > 1.5 || r.aandacht || !kanPraten(r, navigatie)) return false;
    if (r.fase === 'is er') return true;
    const voor = (Math.sin(ik.hoek) * (r.houding.x - ik.x) - Math.cos(ik.hoek) * (r.houding.z - ik.z)) / Math.max(weg, 0.1);
    return weg < BEREIK_M && voor > KIJKT_AAN;
  }

  return (ik: Stand): Bedienbaar[] => mensen().filter((r) => isTeSpreken(r, ik)).map((r) => ({
    id: `reiziger-${r.wie}`,
    naam: naamVan(r),
    plek: () => ({ ...kruin(r), y: kruin(r).y - 0.35 }),
    sta: () => sta(r, ik),
    bereik: BEREIK_M,
    handelingen: () => [{ id: 'praat', naam: 'Praat', gebaar: 'praten' as const, doe: () => praat(r) }],
  }));
}

/** Praten met reizigers, en horen wat er om je heen gezegd wordt. */
export function maakPraat({ mensen, navigatie, speler, camera, teksten, omgeving, toeval, rustig }: Opzet) {
  let scherm: Praatscherm | null = null;
  let toonde = false;
  const lader = maakLader(teksten);
  const wolkjes = maakWolkjes(camera);
  const gesprekken = maakGesprekken({ wolkjes, omgeving, toeval, meld: (stand) => scherm?.bijGesprek(stand) });
  const [babbels, botsen] = [maakBabbels(wolkjes, toeval), maakBotsen(wolkjes, toeval)];
  const beeld = camera && maakPraatcamera(camera, navigatie, rustig);
  /** Wie je net aansprak, terwijl de verhalen nog laden. */
  let gevraagd: Reiziger | null = null;
  const punten = maakAanspreekpunten({ mensen, navigatie }, (r) => {
    const { wie } = r;
    gevraagd = r;
    wolkjes.stil();
    r.aandacht = { voor: speler.plek, gebaar: 'luisteren', gezicht: 'neutraal' };
    lader.lang().then(
      (verhalen) => {
        gevraagd = null;
        if (r.wie === wie) gesprekken.spreekAan(r, speler.plek, verhalen);
      },
      () => {
        gevraagd = null;
        laatGaan(groepVan(r));
        scherm?.bijBericht(LUKT_NIET);
      },
    );
  });

  return {
    /** Voor het geluid: elke zin die iemand zegt. */
    bijZeg: wolkjes.bijZeg,
    zetScherm: (nieuw: Praatscherm) => void (scherm = nieuw),
    dingen(ik: Stand) {
      const bij = punten(ik);
      // Vast laden, zodat iemand meteen antwoord geeft.
      if (bij.length > 0) lader.lang().catch(() => {});
      return bij;
    },
    antwoord: gesprekken.antwoord,
    ietsAnders: () => void lader.lang().then(gesprekken.ietsAnders, () => scherm?.bijBericht(LUKT_NIET)),
    stop: gesprekken.stop,
    /** De trein van deze persoon is er. Een gesprek met jou houdt dan op. */
    treinIsEr(r: Reiziger) {
      if (gesprekken.met() === r) gesprekken.breekAf(DAAR_IS_HIJ[Math.floor(toeval() * DAAR_IS_HIJ.length)]!);
      laatGaan(groepVan(r));
    },
    /** Met wie je nu praat. */
    met: gesprekken.met,
    /** Schuift het beeld naast je schouder; roep dit na de gewone camera aan. */
    kader: (sec: number, ik: Stand) =>
      beeld?.ververs(sec, ik, Math.hypot(speler.vx, speler.vz) < LOOPT_WEG_MS ? gesprekken.met() : null),
    ververs(sec: number) {
      const [er, kort] = [mensen(), lader.kort()];
      gesprekken.ververs(sec, speler.plek);
      if (kort) {
        if (gevraagd ?? gesprekken.met()) babbels.stop();
        else {
          botsen(sec, er, speler, kort.botszinnen);
          if (!wolkjes.voorJou()) babbels.ververs(sec, er, speler.plek, kort, omgeving);
        }
      }
      const wolk = wolkjes.ververs(sec);
      if (wolk || toonde) scherm?.bijWolk(wolk);
      toonde = wolk !== null;
    },
  };
}

export type Praat = ReturnType<typeof maakPraat>;
export type { Praatstand, Wolk };
