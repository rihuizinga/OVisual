import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Drukte, Omstander } from '../../navigatie';
import { opzij, poortmaat, voorbij, type Poortmaat } from '../../navigatie/vloeren/poort';
import { SPRONG, springOver, VERDER_MS } from '../../personage/beweging/springen/baan';
import type { Speler } from '../speler';
import type { Houding, Plaats, Vloer } from '../typen';

export const IN_DE_WEG = 'Er staat iemand in de weg. Probeer het zo nog eens.';

/** Bovenkant van de deurtjes. */
const HOOG_M = 1.14;
/** Zo ver na het poortje loop je weer gewoon. */
const NA_M = 0.35;
/** Eerst recht ervoor gaan staan; is er zo lang geen ruimte, dan gaat het niet door. */
const [KLAAR_SEC, GEDULD_SEC] = [0.45, 4];
const [SCHUIF_MS, DRAAI_PER_SEC, RECHT_M, RECHT_RAD] = [0.9, 6, 0.04, 0.1];
/** Rond de sprong moet het leeg zijn, nu en zo meteen: een sprong stopt niet halverwege. */
const [LEEG_M, RECHTS_M, STRAKS_SEC] = [0.95, 0.9, [0, 0.5, 1]];
/** Je begint waar je staat; dat verschil is in dit deel van de sprong weg. */
const INLOOP = 0.3;
/** Sta je ineens heel ergens anders, dan is de sprong voorbij. */
const WEGGEZET_M = 1;

/** Houding van iemand die misschien net springt. */
export type Springhouding = Houding & { sprong?: { voortgang: number; midden: { x: number; z: number }; hoog: number } };

interface Rit {
  vloer: Vloer;
  maat: Poortmaat;
  /** 1 met de looprichting van het poortje mee, -1 ertegenin. */
  kant: 1 | -1;
  fase: 'klaarstaan' | 'springt' | 'loopt uit';
  sec: number;
  dicht: number;
  /** Hoeveel meter je verder of minder ver stond dan waar een sprong begint. */
  verschil: number;
  plek: Plaats;
  gemeld: boolean;
}

interface Opzet {
  speler: Pick<Speler, 'stand' | 'bezig' | 'verplaats'>;
  drukte: () => Drukte | undefined;
  /** Je bent over het midden: nu gaat het alarm. */
  bijErover: (vloer: Vloer) => void;
  /** Ga je de lucht in, of ben je het poortje weer uit? Zolang blijft het onder je dicht. */
  bijLucht: (inDeLucht: boolean) => void;
  bijBericht: (tekst: string) => void;
}

const punt = ({ x, z, rx, rz }: Poortmaat, langs: number, zij: number, y: number): Plaats =>
  ({ x: x + rx * langs - rz * zij, y, z: z + rz * langs + rx * zij });
const naarNul = (waarde: number, stap: number) => Math.sign(waarde) * Math.max(0, Math.abs(waarde) - stap);

/** Is er plaats om over te springen en neer te komen? De benen zwaaien ook over het kastje rechts. */
function isVrij({ maat, kant, plek }: Rit, drukte: Drukte | undefined): boolean {
  const plekken = [punt(maat, 0, 0, plek.y), punt(maat, 0, RECHTS_M * kant, plek.y), punt(maat, (maat.diep + NA_M) * kant, 0, plek.y)];
  let vrij = true;
  drukte?.rond(plek, 5, ({ plek: { x, z }, vx, vz }: Omstander) => {
    vrij &&= STRAKS_SEC.every((sec) => plekken.every((daar) => Math.hypot(x + vx * sec - daar.x, z + vz * sec - daar.z) > LEEG_M));
  });
  return vrij;
}

function beginRit(vloer: Vloer, { x, y, z }: Plaats): Rit {
  const maat = poortmaat(vloer);
  const kant = voorbij(maat, { x, z }) < 0 ? 1 : -1;
  return { vloer, maat, kant, fase: 'klaarstaan', sec: 0, dicht: 0, verschil: 0, plek: { x, y, z }, gemeld: false };
}

const isWeggezet = ({ plek }: Rit, { x, y, z }: Plaats) =>
  Math.hypot(x - plek.x, z - plek.z) > WEGGEZET_M || Math.abs(y - plek.y) > WEGGEZET_M;

/** Jouw sprong over een dicht poortje: recht ervoor gaan staan, springen, en nog een pas doorlopen. */
export function maakSprong({ speler, drukte, bijErover, bijLucht, bijBericht }: Opzet) {
  let rit: Rit | null = null;

  function stop() {
    if (rit && rit.fase !== 'klaarstaan') bijLucht(false);
    rit = null;
  }

  /** Staat klaar tot het poortje dicht is en er ruimte is. Geeft hoe ver je langs het poortje bent. */
  function staKlaar(nu: Rit, langs: number, isRecht: boolean): number {
    nu.dicht = nu.vloer.open?.() === false ? nu.dicht : 0;
    if (isRecht && nu.dicht > KLAAR_SEC && isVrij(nu, drukte())) {
      Object.assign(nu, { fase: 'springt', sec: 0, verschil: langs + SPRONG.voor });
      bijLucht(true);
    }
    return langs;
  }

  function spring(nu: Rit): number {
    const voortgang = Math.min(1, nu.sec / SPRONG.duur);
    const langs = springOver(voortgang, 0) + nu.verschil * Math.max(0, 1 - voortgang / INLOOP);
    if (langs > 0 && !nu.gemeld) {
      nu.gemeld = true;
      bijErover(nu.vloer);
    }
    if (voortgang === 1) nu.fase = 'loopt uit';
    return langs;
  }

  function zet(nu: Rit, sec: number, houding: Houding): Springhouding {
    const { maat, kant } = nu;
    const [langs, zij] = [voorbij(maat, nu.plek) * kant, naarNul(opzij(maat, nu.plek), SCHUIF_MS * sec)];
    const draai = naarNul(kortsteDraai(Math.atan2(maat.rx * kant, -maat.rz * kant) - houding.hoek), DRAAI_PER_SEC * sec);
    const isRecht = Math.abs(zij) < RECHT_M && Math.abs(draai) < RECHT_RAD;
    nu.sec += sec;
    nu.dicht += sec;
    const nieuw = nu.fase === 'klaarstaan' ? staKlaar(nu, langs, isRecht) : nu.fase === 'springt' ? spring(nu) : langs + VERDER_MS * sec;
    const plek = punt(maat, nieuw * kant, zij, nu.plek.y);
    const snelheid = sec > 0 ? Math.hypot(plek.x - nu.plek.x, plek.z - nu.plek.z) / sec : 0;
    nu.plek = plek;
    const stand = { ...plek, hoek: Math.atan2(maat.rx * kant, -maat.rz * kant) - draai };
    speler.verplaats(stand);
    const sprong = nu.fase === 'springt'
      ? { voortgang: Math.min(1, nu.sec / SPRONG.duur), midden: { x: maat.x, z: maat.z }, hoog: HOOG_M } : undefined;
    return { ...stand, gebaar: snelheid > 0.1 ? 'lopen' : 'staan', snelheid, sprong };
  }

  return {
    /** Over welk poortje je nu gaat. */
    over: () => rit?.vloer ?? null,
    begin: (vloer: Vloer) => void (rit = beginRit(vloer, speler.stand())),
    /** Elk beeld, nadat de speler een stap deed. Tijdens de sprong bepaalt de sprong waar je bent. */
    ververs(sec: number, houding: Houding, stuurt: boolean): Springhouding {
      if (!rit) return houding;
      const duurtLang = rit.fase === 'klaarstaan' && rit.sec > GEDULD_SEC;
      if (duurtLang) bijBericht(IN_DE_WEG);
      // Wie zelf gaat lopen, ziet ervan af; in de lucht kan dat niet meer.
      if (duurtLang || speler.bezig() !== 'lopen' || isWeggezet(rit, houding) || (stuurt && rit.fase !== 'springt')) {
        stop();
        return houding;
      }
      const na = zet(rit, sec, houding);
      if (rit.fase === 'loopt uit' && voorbij(rit.maat, rit.plek) * rit.kant >= rit.maat.diep + NA_M) stop();
      return na;
    },
    stop,
  };
}
