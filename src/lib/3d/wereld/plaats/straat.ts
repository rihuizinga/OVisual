import type { Plattegrond } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import { straatVloeren, voegRustigToe, type RustigeNavigatie } from '../../navigatie';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import type { Speler } from '../speler';
import type { Hindernis, Plaats, Vloer } from '../typen';
import { dichtstbij, zoekLandingRustig } from './landing';
import { maakPanden } from './panden';
import { OPEN_LUCHT, type Ruimte } from './ruimte';

/** Zo ver rond het station kun je over straat lopen. */
export const STRAAT_M = 180;
/** Meer rekentijd per beeld zou je merken. */
const WERK_MS = 4;
/** Wacht je op een weg, dan mag het even iets meer zijn. */
const VRAAG_MS = 8;
/** Kan de wissel hier niet, dan proberen we het pas weer als je zo ver verder bent. */
const OPNIEUW_NA_M = 3;
/** Vlak bij je zetten we niets neer waar je tegenaan loopt; anders sta je er ineens in. */
const NIET_OP_JOU_M = 1.2;

interface Opzet {
  plattegrond: Plattegrond;
  navigatie: RustigeNavigatie;
  /** Smalle paden die er liggen tot de echte straten er zijn. */
  paden: readonly Vloer[];
  haalPadenWeg: () => void;
  /** Gebouwen die het station zelf tekent. */
  vervangt: Punt[][];
  /** Hier ligt geen straat: het station zelf, en trappen en hellingen naar beneden. */
  openingen: Punt[][];
  /** Van hieruit moet je overal kunnen komen. */
  begin: Plaats;
  landingsplekken: readonly Plaats[];
  binnen: (plek: Plaats) => boolean;
}

type Wie = Pick<Speler, 'stand' | 'bezig' | 'onderweg'>;

/** Haalt de oude paden pas weg als jij ergens staat waar je daarna ook verder kunt. */
function maakWissel({ navigatie, paden, haalPadenWeg, begin }: Opzet) {
  let haalWeg = haalPadenWeg;
  let vorige: Plaats | null = null;
  let bezig = false;

  async function kanVerder(wie: Wie): Promise<boolean> {
    const ik = wie.stand();
    const vloer = wie.bezig() === 'vliegen' ? null : navigatie.vloerBij(ik);
    if (wie.bezig() !== 'vliegen' && !vloer) return false;
    return vloer?.soort !== 'straat' || (await navigatie.vraagRoute(ik, begin, { metKaart: true })) !== null;
  }

  /** Geeft waar zodra de paden weg zijn. */
  return async (wie: Wie): Promise<boolean> => {
    const ik = wie.stand();
    if (bezig || wie.onderweg() || (vorige && Math.hypot(ik.x - vorige.x, ik.z - vorige.z) < OPNIEUW_NA_M)) return false;
    [bezig, vorige] = [true, { ...ik }];
    haalWeg();
    const gelukt = await kanVerder(wie);
    if (!gelukt) haalWeg = navigatie.voegToe({ vloeren: paden });
    bezig = false;
    return gelukt;
  };
}

/** Alles waar je op straat omheen loopt, in één keer: elke verandering laat het zoeken van een weg opnieuw beginnen. */
function zetNeer(navigatie: RustigeNavigatie, spullen: readonly Hindernis[], ik: Plaats) {
  const hindernissen = spullen.filter(({ vlak }) => {
    const [x, z] = vlak[0]!;
    return Math.hypot(x, z) < STRAAT_M && vlak.every(([px, pz]) => Math.hypot(px - ik.x, pz - ik.z) > NIET_OP_JOU_M);
  });
  navigatie.voegToe({ vloeren: [], hindernissen });
}

/** De straat rond een station: eerst smalle paden, en zodra de kaart er is echte stoepen, pleinen en oversteekplaatsen. */
export function maakStraat(opzet: Opzet) {
  const { plattegrond, navigatie, vervangt, openingen, binnen } = opzet;
  const wissel = maakWissel(opzet);
  let { landingsplekken } = opzet;
  let panden: Ruimte = OPEN_LUCHT;
  let stap: ((wie: Wie) => void) | null = null;
  let spullen: readonly Hindernis[] | null = null;
  let [ligt, gewisseld] = [false, false];
  /** Hoeveel wegen er nu gezocht worden voor de speler. */
  let vragen = 0;

  const wachtOpWissel = (wie: Wie) => {
    if (!gewisseld) void wissel(wie).then((klaar) => void (gewisseld ||= klaar));
  };
  function zoekLanding() {
    const landing = zoekLandingRustig(navigatie, STRAAT_M, (plek) => !binnen(plek));
    return () => {
      const plekken = landing(WERK_MS);
      if (plekken) [landingsplekken, stap] = [plekken.length ? plekken : landingsplekken, wachtOpWissel];
    };
  }

  return {
    /** Gebouwen langs de straat. */
    dicht: (x: number, y: number, z: number) => panden.dicht(x, y, z),
    /** Liggen de echte straten er al? Tot die tijd zijn er alleen smalle paden. */
    ligt: () => ligt,
    landing: (plek: Plaats) => dichtstbij(landingsplekken, plek),
    leg({ wegdelen, terrein }: Grond) {
      if (stap) return;
      const naar = maakProjectie(plattegrond.station);
      const vloeren = straatVloeren({ wegdelen, terrein, plattegrond, naar, openingen, straal: STRAAT_M });
      if (vloeren.length === 0) return;
      panden = maakPanden(terrein, naar, vervangt, STRAAT_M);
      const toevoeging = voegRustigToe(navigatie, vloeren);
      stap = () => {
        if (!toevoeging.werk(WERK_MS)) return;
        [ligt, stap] = [true, zoekLanding()];
      };
    },
    /** Bomen, lantaarns en bankjes; ze staan er pas als de straat ligt. */
    zetSpullen: (nieuw: readonly Hindernis[]) => void (spullen = [...(spullen ?? []), ...nieuw]),
    /**
     * Een weg voor de speler. Zolang die gezocht wordt, ligt het leggen van de straat stil: elk nieuw stuk vloer
     * zou het zoeken opnieuw laten beginnen.
     */
    async zoekWeg(...vraag: Parameters<RustigeNavigatie['vraagRoute']>) {
      vragen++;
      try {
        return await navigatie.vraagRoute(...vraag);
      } finally {
        vragen--;
      }
    },
    /** Elk beeld een klein stukje verder werken. */
    ververs(wie: Wie) {
      if (vragen === 0) stap?.(wie);
      if (vragen === 0 && ligt && spullen) {
        zetNeer(navigatie, spullen, wie.stand());
        // Landen doe je niet in een boom of op een bankje.
        [spullen, stap] = [null, zoekLanding()];
      }
      navigatie.werk(vragen > 0 ? VRAAG_MS : WERK_MS);
    },
  };
}

export type Straat = ReturnType<typeof maakStraat>;
