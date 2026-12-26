import type { Meubel } from '../basis/inrichting';
import { doos, voegSamen, zacht, type Vorm } from '../basis/vormen';
import { DONKERSTAAL, GLASVERF, HOUT, licht, STAAL } from './verven';

const ruit = (b: number, h: number, x: number, y: number, z: number, d = 0.02): Vorm => doos([b, h, d], [x, y, z], GLASVERF);

/** Glazen scherm tegen de wind, met een bank aan beide kanten. */
function windscherm(): Meubel {
  return {
    dichtbij: voegSamen([
      ...[-1.5, 0, 1.5].map((x) => doos([0.06, 2.15, 0.06], [x, 0, 0], DONKERSTAAL)),
      doos([3.06, 0.06, 0.07], [0, 2.12, 0], DONKERSTAAL),
      doos([3.06, 0.05, 0.05], [0, 0.12, 0], DONKERSTAAL),
      ...[1, -1].flatMap((kant) => [
        zacht([2.7, 0.05, 0.36], [0, 0.44, kant * 0.27], HOUT, 0.02),
        ...[-1.1, 1.1].map((x) => doos([0.05, 0.44, 0.3], [x, 0, kant * 0.25], DONKERSTAAL)),
      ]),
    ]),
    ver: voegSamen([
      doos([3.06, 0.06, 0.07], [0, 2.12, 0], DONKERSTAAL),
      doos([2.7, 0.05, 0.9], [0, 0.44, 0], HOUT),
      doos([0.06, 2.15, 0.06], [-1.5, 0, 0], DONKERSTAAL),
      doos([0.06, 2.15, 0.06], [1.5, 0, 0], DONKERSTAAL),
    ]),
    glas: voegSamen([ruit(1.42, 1.92, -0.75, 0.18, 0), ruit(1.42, 1.92, 0.75, 0.18, 0)]),
    voet: [3.1, 0.92],
    hoogte: 2.18,
    zitjes: [-0.9, 0, 0.9].map((x) => ({ x, y: 0.47, z: 0.27 })),
  };
}

/** Verwarmde wachtruimte van glas, open aan de voorkant. */
function wachtruimte(): Meubel {
  const [b, d, h] = [6, 1.9, 2.45];
  const stijlen = [-3, -1.5, 0, 1.5, 3];
  return {
    dichtbij: voegSamen([
      ...stijlen.map((x) => doos([0.07, h, 0.07], [x, 0, -d / 2], DONKERSTAAL)),
      ...[-3, -1.05, 1.05, 3].map((x) => doos([0.07, h, 0.07], [x, 0, d / 2], DONKERSTAAL)),
      doos([b + 0.2, 0.12, d + 0.2], [0, h, 0], { kleur: '#d9dddf', ruw: 0.4, metaal: 0.3 }),
      doos([b - 0.4, 0.03, 0.12], [0, h - 0.03, 0], licht('#fff0d2', 1)),
      zacht([5.4, 0.05, 0.42], [0, 0.44, -0.62], HOUT, 0.02),
      zacht([5.4, 0.3, 0.04], [0, 0.6, -0.85], HOUT, 0.015),
      ...[-2.4, -0.8, 0.8, 2.4].map((x) => doos([0.05, 0.44, 0.36], [x, 0, -0.62], STAAL)),
    ]),
    ver: voegSamen([
      doos([b + 0.2, 0.12, d + 0.2], [0, h, 0], STAAL),
      doos([5.4, 0.4, 0.42], [0, 0.1, -0.62], HOUT),
      ...[-3, 3].flatMap((x) => [-d / 2, d / 2].map((z) => doos([0.07, h, 0.07], [x, 0, z], DONKERSTAAL))),
    ]),
    glas: voegSamen([
      ...[-2.25, -0.75, 0.75, 2.25].map((x) => ruit(1.42, h - 0.2, x, 0.1, -d / 2)),
      ruit(1.86, h - 0.2, -2.02, 0.1, d / 2),
      ruit(1.86, h - 0.2, 2.02, 0.1, d / 2),
      doos([0.02, h - 0.2, d - 0.1], [-3, 0.1, 0], GLASVERF),
      doos([0.02, h - 0.2, d - 0.1], [3, 0.1, 0], GLASVERF),
    ]),
    hoogte: h,
    zitjes: [-2, -1.2, -0.4, 0.4, 1.2, 2].map((x) => ({ x, y: 0.47, z: -0.58 })),
  };
}

export const GLASWERK = { windscherm: windscherm(), wachtruimte: wachtruimte() } satisfies Record<string, Meubel>;
