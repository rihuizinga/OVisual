import type { Meubel } from '../basis/inrichting';
import { buis, doos, voegSamen, zacht, type Verf } from '../basis/vormen';
import { DONKERSTAAL, licht, STAAL, WIT, ZWART } from './verven';

/** Kluisjes in drie maten met een scherm in het midden. */
function kluiswand(): Meubel {
  const deur: Verf = { kleur: '#2c5aa8', ruw: 0.4, metaal: 0.2 };
  const vakken = [-1, 1].flatMap((kant) =>
    [0.08, 0.52, 0.96, 1.5].flatMap((y, i) =>
      [0, 1].map((k) => zacht([0.48, i === 3 ? 0.44 : i === 2 ? 0.5 : 0.4, 0.03], [kant * (0.5 + k * 0.52), y, 0.31], deur, 0.012)),
    ),
  );
  const sloten = [-1, 1].flatMap((kant) =>
    [0.24, 0.68, 1.16, 1.68].flatMap((y) =>
      [0, 1].map((k) => doos([0.05, 0.05, 0.02], [kant * (0.5 + k * 0.52) + 0.18, y, 0.326], STAAL)),
    ),
  );
  return {
    dichtbij: voegSamen([
      zacht([2.6, 2.02, 0.6], [0, 0, 0], { kleur: '#d5d8d9', ruw: 0.45 }, 0.02),
      ...vakken,
      ...sloten,
      doos([0.34, 0.26, 0.02], [0, 1.2, 0.305], licht('#cfe6ff', 0.12)),
      doos([0.3, 0.5, 0.02], [0, 0.6, 0.302], ZWART),
    ]),
    ver: voegSamen([
      doos([2.6, 2.02, 0.6], [0, 0, 0], { kleur: '#d5d8d9', ruw: 0.5 }),
      ...[-0.77, 0.77].map((x) => doos([1, 1.9, 0.02], [x, 0.06, 0.31], deur)),
    ]),
    voet: [2.6, 0.62],
    hoogte: 2.02,
  };
}

/** Dichte deur in een kozijn, zoals van een toilet of dienstruimte. */
function dichtedeur(): Meubel {
  return {
    dichtbij: voegSamen([
      doos([1.16, 2.24, 0.1], [0, 0, 0], STAAL),
      doos([1, 2.12, 0.04], [0, 0.02, 0.05], { kleur: '#e4e7e7', ruw: 0.4 }),
      doos([0.14, 0.03, 0.05], [0.38, 1.05, 0.08], DONKERSTAAL),
      doos([0.8, 0.22, 0.01], [0, 0.06, 0.075], STAAL),
    ]),
    voet: [1.16, 0.2],
    hoogte: 2.24,
  };
}

/** Kraantje voor je eigen fles. */
function watertap(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.34, 1.35, 0.26], [0, 0, 0], { kleur: '#1b76b8', ruw: 0.35 }, 0.05),
      doos([0.26, 0.34, 0.02], [0, 0.78, 0.125], { kleur: '#dfe8ec', ruw: 0.25 }),
      buis(0.018, 0.08, [0, 1.0, 0.16], STAAL, 8),
      doos([0.24, 0.02, 0.16], [0, 0.76, 0.18], STAAL),
      zacht([0.07, 0.07, 0.03], [0, 1.2, 0.13], WIT, 0.02),
    ]),
    voet: [0.34, 0.42],
    hoogte: 1.35,
    zicht: 80,
  };
}

/** Automaat met zes planken achter glas, rechts het paneel om te betalen. */
function snoepautomaat(): Meubel {
  const kast: Verf = { kleur: '#23282d', ruw: 0.35, metaal: 0.3 };
  const kleuren = ['#c8322b', '#e8a326', '#2f6fc4', '#3b8f4e', '#7a4a2b', '#d9d4c8'];
  const planken = [0, 1, 2, 3, 4, 5].flatMap((rij) => {
    const y = 0.56 + rij * 0.2;
    const waar = Array.from({ length: 7 }, (_, i) => {
      const hoog = rij < 2 ? 0.15 : 0.11 + ((i * 5 + rij) % 3) * 0.015;
      const kleur = kleuren[(i * 3 + rij * 2 + (i >> 1)) % kleuren.length]!;
      return doos([0.055, hoog, 0.03], [-0.38 + i * 0.087, y + 0.012, 0.3], { kleur, ruw: 0.5, gloed: 0.1 });
    });
    return [doos([0.62, 0.012, 0.3], [-0.12, y, 0.2], STAAL), ...waar];
  });
  return {
    dichtbij: voegSamen([
      zacht([1, 1.85, 0.62], [0, 0, -0.06], kast, 0.03),
      doos([0.68, 1.28, 0.02], [-0.12, 0.5, 0.255], { kleur: '#e9ecec', ruw: 0.7, gloed: 0.22 }),
      ...planken,
      ...[-0.47, 0.23].map((x) => doos([0.03, 1.34, 0.12], [x, 0.47, 0.3], kast)),
      doos([0.73, 0.04, 0.12], [-0.12, 1.78, 0.3], kast),
      doos([0.73, 0.3, 0.12], [-0.12, 0.17, 0.3], kast),
      doos([0.5, 0.14, 0.01], [-0.12, 0.25, 0.362], ZWART),
      doos([0.24, 1.6, 0.1], [0.37, 0.2, 0.3], { kleur: '#c8322b', ruw: 0.4 }),
      doos([0.15, 0.1, 0.01], [0.37, 1.36, 0.352], licht('#cfe6ff', 0.3)),
      doos([0.12, 0.16, 0.02], [0.37, 1.12, 0.352], ZWART),
    ]),
    ver: voegSamen([
      doos([1, 1.85, 0.62], [0, 0, -0.06], kast),
      doos([0.68, 1.28, 0.02], [-0.12, 0.5, 0.26], { kleur: '#a89a86', ruw: 0.7, gloed: 0.15 }),
      doos([0.24, 1.6, 0.1], [0.37, 0.2, 0.26], { kleur: '#c8322b', ruw: 0.4 }),
    ]),
    glas: voegSamen([doos([0.66, 1.28, 0.008], [-0.12, 0.5, 0.352], { kleur: '#ffffff', ruw: 0.05 })]),
    voet: [1, 0.76],
    hoogte: 1.85,
  };
}

/** Kastje met een hartstarter. */
function aed(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.42, 0.5, 0.2], [0, 1.15, 0], { kleur: '#0f8a4d', ruw: 0.4 }, 0.03),
      doos([0.3, 0.3, 0.01], [0, 1.24, 0.102], WIT),
      doos([0.2, 0.06, 0.012], [0, 1.36, 0.104], { kleur: '#0f8a4d', ruw: 0.4 }),
      doos([0.06, 0.2, 0.012], [0, 1.29, 0.104], { kleur: '#0f8a4d', ruw: 0.4 }),
    ]),
    hoogte: 1.7,
    zicht: 60,
  };
}

export const DIENSTEN = {
  kluiswand: kluiswand(),
  dichtedeur: dichtedeur(),
  watertap: watertap(),
  aed: aed(),
  snoepautomaat: snoepautomaat(),
} satisfies Record<string, Meubel>;
