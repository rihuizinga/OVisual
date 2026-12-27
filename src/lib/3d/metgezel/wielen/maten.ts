import { DUWT_OP_M, STOELMAAT } from '../../personage/beweging/rolstoel/rolstoel';
import type { Stand } from '../../wereld/typen';

/** Wat iemand met twee handen voor zich uit duwt. */
export const WIELGOED = ['kinderwagen', 'buggy', 'rollator'] as const;
export type Wielsoort = (typeof WIELGOED)[number];

/** Waar de handen van wie duwt de stang vasthouden: hoog, opzij, en zo ver voor de plek van die persoon. */
export const STANG = { x: STOELMAAT.handvat.x, y: STOELMAAT.handvat.y, vooruit: DUWT_OP_M - STOELMAAT.handvat.z } as const;

interface Wiel {
  /** Naar rechts en vooruit, vanaf de plek van wie duwt. */
  x: number;
  vooruit: number;
  straal: number;
  breed: number;
}
export interface Wielmaat {
  wielen: readonly Wiel[];
  /** Hoe ver het geheel voor iemand uit steekt, en waar het midden ligt om omheen te lopen. */
  lang: number;
  midden: number;
  /** Zo ver blijven anderen uit de buurt van dat midden. */
  straal: number;
  tempo: number;
  kleuren: readonly string[];
}

const paar = (x: number, vooruit: number, straal: number, breed: number): Wiel[] =>
  [-x, x].map((kant) => ({ x: kant, vooruit, straal, breed }));

export const WIELMAAT: Record<Wielsoort, Wielmaat> = {
  kinderwagen: {
    wielen: [...paar(0.27, 0.62, 0.15, 0.045), ...paar(0.24, 1.16, 0.115, 0.045)],
    lang: 1.35, midden: 0.9, straal: 0.5, tempo: 1.15,
    kleuren: ['#2d3a52', '#6b6f66', '#8a3f3a', '#a8937a', '#33323a'],
  },
  buggy: {
    wielen: [...paar(0.23, 0.6, 0.095, 0.035), ...paar(0.2, 1.08, 0.085, 0.035)],
    lang: 1.22, midden: 0.85, straal: 0.45, tempo: 1.2,
    kleuren: ['#3f6f8a', '#b04a3c', '#4b5a4a', '#d2a13c', '#55506b'],
  },
  rollator: {
    wielen: [...paar(0.27, 0.36, 0.1, 0.032), ...paar(0.24, 0.92, 0.1, 0.032)],
    lang: 1.02, midden: 0.65, straal: 0.42, tempo: 0.7,
    kleuren: ['#7a1f2b', '#2f4a63', '#8f9398', '#33323a', '#4b5a4a'],
  },
};

/** De zitting van een rollator: hoe hoog, en hoe ver voor wie erachter staat. */
const ZITTING = { hoog: 0.615, vooruit: 0.66 } as const;

/** Zittend op je eigen rollator, met je rug naar de rijrichting. `stand` is waar je stond toen je hem duwde. */
export const zitOpRollator = ({ x, y, z, hoek }: Stand) => ({
  x: x + Math.sin(hoek) * ZITTING.vooruit, y, z: z - Math.cos(hoek) * ZITTING.vooruit, hoek: hoek + Math.PI,
  zit: true, zitvlak: { hoog: ZITTING.hoog },
});
