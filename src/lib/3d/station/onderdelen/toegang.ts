import type { Meubel } from '../basis/inrichting';
import { buis, doos, schijf, voegSamen, zacht, type Verf } from '../basis/vormen';
import { BLAUW, DONKERSTAAL, GEEL, licht, STAAL, WIT, ZWART } from './verven';

/** Paal om in of uit te checken op een station zonder poortjes. */
function incheckpaal(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.2, 1.02, 0.13], [0, 0.02, 0], { kleur: '#d5d9db', ruw: 0.35, metaal: 0.5 }, 0.04),
      doos([0.34, 0.02, 0.26], [0, 0, 0], STAAL),
      zacht([0.27, 0.42, 0.12], [0, 1.2, 0.03], GEEL, 0.035, { draai: [-24, 0, 0] }),
      zacht([0.2, 0.13, 0.02], [0, 1.29, 0.055], ZWART, 0.008, { draai: [-24, 0, 0] }),
      doos([0.16, 0.085, 0.006], [0, 1.293, 0.067], licht('#7fd1ff', 0.35), { draai: [-24, 0, 0] }),
      zacht([0.17, 0.17, 0.02], [0, 1.125, 0.125], BLAUW, 0.008, { draai: [-24, 0, 0] }),
      schijf(0.055, [0, 0, 0], licht('#ffffff', 0.06)).rotateX(-0.42).translate(0, 1.13, 0.142),
    ]),
    ver: voegSamen([doos([0.2, 1.02, 0.13], [0, 0, 0], STAAL), doos([0.27, 0.42, 0.12], [0, 1, 0.03], GEEL)]),
    voet: [0.34, 0.28],
    hoogte: 1.42,
  };
}

const KAST: Verf = { kleur: '#c4c9cc', ruw: 0.3, metaal: 0.75 };

/** Kast tussen twee doorgangen. De klapdeurtjes zijn los, want die bewegen. */
function poortkast(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.2, 0.92, 1.75], [0, 0.06, 0], KAST, 0.06),
      doos([0.16, 0.06, 1.65], [0, 0, 0], ZWART),
      zacht([0.18, 0.04, 1.7], [0, 0.98, 0], { kleur: '#20262c', ruw: 0.2 }, 0.018),
      ...[1, -1].flatMap((kant) => [
        doos([0.2, 0.24, 0.02], [0, 0.68, kant * 0.872], ZWART),
        doos([0.205, 0.05, 0.3], [0, 0.55, kant * 0.4], BLAUW),
      ]),
    ]),
    ver: voegSamen([doos([0.2, 1, 1.75], [0, 0, 0], KAST), doos([0.18, 0.03, 1.7], [0, 1, 0], ZWART)]),
    voet: [0.2, 1.75],
    hoogte: 1.05,
  };
}

/**
 * Lezer met scherm op de kop van een poortkast: het midden van het scherm (hoogte en afstand tot de deurtjes), de halve maat,
 * hoe dik het is en hoe ver het achterover helt. Groot genoeg om ook van achter je schouder te lezen.
 */
export const LEZER = { midden: [1.27, 0.66], half: [0.17, 0.1275], dik: 0.022, kantel: (32 * Math.PI) / 180 } as const;

function poortlezer(): Meubel {
  const { midden: [y, z], half: [b, h], kantel } = LEZER;
  const helt = { draai: [(-kantel * 180) / Math.PI, 0, 0] } as const;
  return {
    dichtbij: voegSamen([
      zacht([0.16, 0.035, 0.24], [0, 1.012, 0.72], GEEL, 0.012),
      buis(0.05, 0.004, [0, 1.05, 0.76], licht('#ffffff', 0.5), 18),
      doos([0.06, 0.2, 0.04], [0, 1.0, z - 0.05], STAAL),
      zacht([b * 2 + 0.03, h * 2 + 0.03, 0.04], [0, y, z], ZWART, 0.012, helt),
    ]),
    ver: voegSamen([doos([b * 2 + 0.03, h * 2 + 0.03, 0.04], [0, y, z], ZWART, helt), doos([0.16, 0.035, 0.24], [0, 1.012, 0.72], GEEL)]),
    hoogte: 1.42,
  };
}

/** Kaartautomaat met scherm, pasgleuf en bakje. */
function kaartautomaat(): Meubel {
  const kast: Verf = { kleur: '#0f3f98', ruw: 0.35 };
  return {
    dichtbij: voegSamen([
      zacht([0.86, 1.92, 0.5], [0, 0.05, -0.04], kast, 0.04),
      doos([0.8, 0.05, 0.42], [0, 0, -0.04], ZWART),
      doos([0.86, 0.2, 0.02], [0, 1.72, 0.215], GEEL),
      doos([0.78, 1.02, 0.02], [0, 0.64, 0.215], { kleur: '#d6dadd', ruw: 0.35, metaal: 0.5 }),
      doos([0.46, 0.34, 0.014], [-0.1, 1.24, 0.23], ZWART),
      doos([0.42, 0.3, 0.006], [-0.1, 1.26, 0.238], licht('#cfe6ff', 0.55)),
      ...[0, 1, 2].map((i) => doos([0.36, 0.045, 0.004], [-0.1, 1.3 + i * 0.075, 0.243], licht(i ? '#2a62c9' : '#ffc917', 0.6))),
      doos([0.15, 0.2, 0.03], [0.27, 1.02, 0.225], ZWART),
      ...Array.from({ length: 12 }, (_, i) =>
        doos([0.03, 0.03, 0.01], [0.23 + (i % 3) * 0.04, 1.04 + Math.floor(i / 3) * 0.042, 0.242], STAAL),
      ),
      doos([0.13, 0.05, 0.04], [0.27, 1.32, 0.225], ZWART),
      doos([0.09, 0.008, 0.042], [0.27, 1.343, 0.227], licht('#38d27a', 0.9)),
      doos([0.36, 0.14, 0.04], [-0.1, 0.72, 0.215], ZWART),
      doos([0.32, 0.015, 0.06], [-0.1, 0.72, 0.235], STAAL),
      schijf(0.07, [0.27, 0.8, 0.232], GEEL),
    ]),
    ver: voegSamen([
      doos([0.86, 1.97, 0.5], [0, 0, -0.04], kast),
      doos([0.86, 0.2, 0.02], [0, 1.72, 0.215], GEEL),
      doos([0.42, 0.3, 0.01], [-0.1, 1.26, 0.22], licht('#cfe6ff', 0.55)),
    ]),
    voet: [0.88, 0.56],
    hoogte: 1.97,
  };
}

/** Balie van de service, met een scherm en een kaartlezer. */
function servicebalie(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([2.4, 1.02, 0.7], [0, 0.05, 0], WIT, 0.05),
      doos([2.3, 0.05, 0.6], [0, 0, 0], ZWART),
      zacht([2.56, 0.05, 0.86], [0, 1.07, 0], { kleur: '#9b6d40', ruw: 0.4 }, 0.02),
      doos([2.42, 0.12, 0.02], [0, 0.62, 0.35], BLAUW),
      doos([2.2, 0.03, 0.02], [0, 0.1, 0.355], licht('#ffe2b0', 0.8)),
      doos([0.5, 0.32, 0.03], [-0.6, 1.2, -0.12], ZWART),
      doos([0.46, 0.28, 0.004], [-0.6, 1.22, -0.138], licht('#cfe6ff', 0.4)),
      doos([0.04, 0.1, 0.04], [-0.6, 1.12, -0.12], DONKERSTAAL),
      doos([0.12, 0.05, 0.16], [0.4, 1.12, 0.12], ZWART),
    ]),
    voet: [2.56, 0.86],
    hoogte: 1.12,
  };
}

export const TOEGANG = {
  incheckpaal: incheckpaal(),
  poortkast: poortkast(),
  poortlezer: poortlezer(),
  kaartautomaat: kaartautomaat(),
  servicebalie: servicebalie(),
} satisfies Record<string, Meubel>;
