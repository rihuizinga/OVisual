import * as THREE from 'three';
import { leestijd } from '@/lib/gesprek';
import type { Reiziger } from '../typen';
import { kruin } from './wie';

/** Een zin boven iemands hoofd. `x` en `y` zijn delen van het beeld, van links en van boven. */
export interface Wolk {
  tekst: string;
  /** Tegen jou gezegd; anders hoor je het toevallig. */
  voorJou: boolean;
  x: number;
  y: number;
  /** Hoogte van de kin, als deel van het beeld: is er boven het hoofd geen plaats, dan past de zin daaronder. */
  kin?: number;
  /** Wie dit zegt, staat net niet in beeld. */
  buitenBeeld?: boolean;
}

/** Voor het geluid: wie er iets zegt, wat, en of het tegen jou is. */
export type Toehoorder = (r: Reiziger, tekst: string, voorJou: boolean) => void;

const BOVEN_M = 0.16;
/** Van de kruin tot net onder de kin. */
const KIN_M = 0.3;
const [RAND, ONDER] = [0.04, 0.55];

/** Houdt bij wat er boven wie z'n hoofd staat, en hoe lang nog. Eén zin tegelijk. */
export function maakWolkjes(camera?: THREE.Camera) {
  const punt = new THREE.Vector3();
  let hoor: Toehoorder = () => {};
  let nu: { r: Reiziger; wie: number; tekst: string; voorJou: boolean; nog: number } | null = null;

  function waar(r: Reiziger, voorJou: boolean): Pick<Wolk, 'x' | 'y' | 'kin' | 'buitenBeeld'> | null {
    if (!camera) return { x: 0.5, y: 0.5 };
    const { x, y, z } = kruin(r);
    camera.updateMatrixWorld();
    punt.set(x, y + BOVEN_M, z).project(camera);
    const [sx, sy] = [(punt.x + 1) / 2, (1 - punt.y) / 2];
    const inBeeld = !r.inDeWeg && punt.z < 1 && sx > 0 && sx < 1 && sy > 0 && sy < 0.8;
    // Wat iemand tegen jou zegt, lees je ook als die net achter je staat.
    if (!inBeeld) return voorJou ? { x: 0.5, y: 0.3, buitenBeeld: true } : null;
    const kin = (1 - punt.set(x, y - KIN_M, z).project(camera).y) / 2;
    return { x: Math.min(1 - RAND, Math.max(RAND, sx)), y: Math.min(ONDER, sy), kin };
  }

  return {
    /** Zegt iets, en geeft terug hoe lang dat blijft staan. */
    zeg(r: Reiziger, tekst: string, voorJou: boolean): number {
      nu = { r, wie: r.wie, tekst, voorJou, nog: leestijd(tekst) };
      hoor(r, tekst, voorJou);
      return nu.nog;
    },
    bijZeg: (luister: Toehoorder) => void (hoor = luister),
    /** Klinkt zonder wolkje, voor wat er al in het gespreksvenster staat. */
    klink: (r: Reiziger, tekst: string) => hoor(r, tekst, true),
    bezig: () => nu !== null,
    voorJou: () => nu?.voorJou ?? false,
    stil: () => void (nu = null),
    ververs(sec: number): Wolk | null {
      if (!nu) return null;
      nu.nog -= sec;
      const { r, wie, tekst, voorJou, nog } = nu;
      if (nog <= 0 || !r.aanwezig || r.wie !== wie) return (nu = null);
      const plek = waar(r, voorJou);
      return plek && { tekst, voorJou, ...plek };
    },
  };
}

export type Wolkjes = ReturnType<typeof maakWolkjes>;

/** Zolang jij muziek maakt, kletst er niemand; wat het publiek over je spel zegt, hoor je wel. */
export function maakMuziekstilte(wolkjes: Pick<Wolkjes, 'stil'>, met: () => Reiziger | null) {
  let speelt = false;
  return {
    speelt: () => speelt,
    /** Jij gaat aan de piano zitten, of staat weer op. */
    zet(aan: boolean) {
      // Wie net iets aan het zeggen was, houdt zijn mond.
      if (aan && !speelt && !met()) wolkjes.stil();
      speelt = aan;
    },
  };
}

/** Geeft elk beeld door wat er te lezen is, en één keer niets als het stil wordt. */
export function maakWolkmelder(wolkjes: Pick<Wolkjes, 'ververs'>) {
  let toonde = false;
  return (sec: number, scherm: { bijWolk: (wolk: Wolk | null) => void } | null) => {
    const wolk = wolkjes.ververs(sec);
    if (wolk || toonde) scherm?.bijWolk(wolk);
    toonde = wolk !== null;
  };
}
