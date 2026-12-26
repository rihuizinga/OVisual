import type { Punt } from '../spoor/spoorpad';
import { ligtIn } from '../spoor/wereld';
import { lengteas } from '../station/vorm';

/** Hoe hard je vooruit loopt en rechtsom draait, allebei van -1 tot 1. */
export interface Loopinvoer {
  vooruit: number;
  draai: number;
}

export interface Loopstand {
  x: number;
  z: number;
  /** Kijkrichting in radialen; 0 is naar het noorden. */
  hoek: number;
}

export interface Loopgebied {
  perrons: readonly Punt[][];
  /** Trapgaten en andere openingen. */
  gaten: readonly Punt[][];
}

const LOOPSNELHEID = 2.4;
const DRAAISNELHEID = 1.5;
const NAAR_RAND_M = 0.6;
/** Eerst rechtdoor, dan steeds schuiner langs de rand. */
const SCHUIVEN = [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1, 1.4, -1.4];

export function magStaan(x: number, z: number, { perrons, gaten }: Loopgebied): boolean {
  const rondom: Punt[] = [[x + NAAR_RAND_M, z], [x - NAAR_RAND_M, z], [x, z + NAAR_RAND_M], [x, z - NAAR_RAND_M]];
  const opPerron = perrons.some((perron) => rondom.every((punt) => ligtIn(punt, perron)));
  return opPerron && !gaten.some((gat) => rondom.some((punt) => ligtIn(punt, gat)));
}

/** Eén stap van `sec` seconden. Langs een rand schuif je door in plaats van stil te vallen. */
export function zetStap({ x, z, hoek }: Loopstand, { vooruit, draai }: Loopinvoer, sec: number, gebied: Loopgebied): Loopstand {
  const nieuweHoek = hoek + draai * DRAAISNELHEID * sec;
  const meters = vooruit * LOOPSNELHEID * sec;
  const schuin = (bij: number): Punt => {
    const stap = meters * Math.cos(bij);
    return [x + Math.sin(nieuweHoek + bij) * stap, z - Math.cos(nieuweHoek + bij) * stap];
  };
  const doel = SCHUIVEN.map(schuin).find(([a, b]) => magStaan(a, b, gebied));
  return { x: doel?.[0] ?? x, z: doel?.[1] ?? z, hoek: nieuweHoek };
}

/** Plek waar je kunt staan, zo dicht mogelijk bij `doel`, kijkend langs het perron. */
export function zoekBegin(perron: Punt[], doel: Punt, richting: Punt, gebied: Loopgebied): Loopstand | null {
  const hoek = Math.atan2(richting[0], -richting[1]);
  for (let straal = 0; straal < 120; straal += 1) {
    for (let i = 0; i < 16; i++) {
      const [x, z] = [doel[0] + Math.cos((i * Math.PI) / 8) * straal, doel[1] + Math.sin((i * Math.PI) / 8) * straal];
      if (ligtIn([x, z], perron) && magStaan(x, z, gebied)) return { x, z, hoek };
    }
  }
  return null;
}

/** Begin op het perron dat het dichtst bij het doel ligt, en kijk eventueel naar iets toe. */
export function beginVanWandeling(gebied: Loopgebied, doel: Punt, naar?: Punt): Loopstand | null {
  const kansen = gebied.perrons.flatMap((perron) => zoekBegin(perron, doel, lengteas(perron).richting, gebied) ?? []);
  const afstand = ({ x, z }: Loopstand) => Math.hypot(x - doel[0], z - doel[1]);
  const begin = kansen.sort((a, b) => afstand(a) - afstand(b))[0];
  if (!begin) return null;
  return naar ? { ...begin, hoek: Math.atan2(naar[0] - begin.x, begin.z - naar[1]) } : begin;
}
