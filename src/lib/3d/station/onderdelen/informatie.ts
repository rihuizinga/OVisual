import type { Meubel } from '../basis/inrichting';
import { buis, doos, draaivorm, schijf, stang, voegSamen, zacht, type Verf } from '../basis/vormen';
import { BLAUW, DONKERSTAAL, licht, ROOD, STAAL, WIT, ZWART } from './verven';

/** Blauwe zuil met een knop voor informatie en een rode knop voor nood. */
function infozuil(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.42, 2.12, 0.24], [0, 0.03, 0], BLAUW, 0.06),
      doos([0.52, 0.03, 0.34], [0, 0, 0], STAAL),
      doos([0.43, 0.34, 0.25], [0, 1.72, 0], ROOD),
      doos([0.3, 0.62, 0.012], [0, 0.98, 0.121], { kleur: '#cdd2d5', ruw: 0.3, metaal: 0.7 }),
      schijf(0.045, [-0.07, 1.42, 0.132], licht('#ff4040', 0.7)),
      schijf(0.045, [0.07, 1.42, 0.132], licht('#5aa9ff', 0.7)),
      ...[0, 1, 2, 3, 4].map((i) => doos([0.16, 0.008, 0.004], [0, 1.2 + i * 0.024, 0.128], ZWART)),
      schijf(0.014, [0, 1.08, 0.13], ZWART),
      buis(0.05, 0.05, [0, 2.15, 0], licht('#5aa9ff', 1), 14),
      doos([0.05, 0.13, 0.006], [0, 1.8, 0.127], WIT),
      schijf(0.032, [0, 1.99, 0.13], WIT),
    ]),
    ver: voegSamen([doos([0.42, 2.15, 0.24], [0, 0, 0], BLAUW), doos([0.43, 0.34, 0.25], [0, 1.72, 0], ROOD)]),
    voet: [0.52, 0.34],
    hoogte: 2.2,
  };
}

/** Hoge grijze zuil met een blauwe i; met `intercom` ook een groen lampje, een luidspreker en een knop. Naar een foto van de eigenaar. */
function grijzeZuil(intercom: boolean): Meubel {
  const GRIJS: Verf = { kleur: '#8f969b', ruw: 0.4, metaal: 0.45 };
  const I: Verf = { kleur: '#1d63c8', ruw: 0.4, gloed: 0.25 };
  return {
    dichtbij: voegSamen([
      zacht([0.36, 2.05, 0.2], [0, 0.03, 0], GRIJS, 0.03),
      doos([0.42, 0.03, 0.28], [0, 0, 0], DONKERSTAAL),
      doos([0.3, 0.3, 0.012], [0, 1.68, 0.1], WIT),
      doos([0.055, 0.13, 0.006], [0, 1.71, 0.108], I),
      schijf(0.034, [0, 1.885, 0.113], I),
      ...(intercom ? [
        doos([0.24, 0.42, 0.012], [0, 1.05, 0.1], ZWART),
        schijf(0.03, [0, 1.38, 0.114], licht('#35e07a', 1)),
        ...[0, 1, 2, 3].map((i) => doos([0.13, 0.008, 0.004], [0, 1.24 + i * 0.024, 0.113], STAAL)),
        schijf(0.028, [0, 1.13, 0.114], STAAL),
      ] : []),
    ]),
    ver: voegSamen([doos([0.36, 2.08, 0.2], [0, 0, 0], GRIJS), doos([0.3, 0.3, 0.012], [0, 1.68, 0.1], WIT)]),
    voet: [0.42, 0.28],
    hoogte: 2.08,
  };
}

/** Klein laag paaltje met een groene kop. */
function groenpaaltje(): Meubel {
  return {
    dichtbij: voegSamen([
      buis(0.05, 0.82, [0, 0, 0], STAAL, 12),
      zacht([0.16, 0.2, 0.12], [0, 0.8, 0], { kleur: '#12924c', ruw: 0.4 }, 0.03),
    ]),
    voet: [0.18, 0.18],
    hoogte: 1,
  };
}

/** Kast voor de plattegrond en de vertrekstaten, op twee poten. */
function kaartkast(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([1.3, 1.35, 0.1], [0, 0.72, 0], BLAUW, 0.03),
      ...[-0.55, 0.55].map((x) => doos([0.07, 2.1, 0.07], [x, 0, -0.07], DONKERSTAAL)),
      doos([1.24, 0.03, 0.05], [0, 2.02, 0.06], licht('#fff2d8', 0.9)),
    ]),
    ver: doos([1.3, 1.35, 0.1], [0, 0.72, 0], BLAUW),
    voet: [1.3, 0.24],
    hoogte: 2.1,
  };
}

/** Behuizing van de klok; de wijzerplaten en wijzers worden er los in gezet. Hangt met het midden op y = 0. */
function klokkast(): Meubel {
  return {
    dichtbij: voegSamen([zacht([0.78, 0.78, 0.2], [0, -0.39, 0], BLAUW, 0.05), buis(0.03, 0.5, [0, 0.38, 0], STAAL, 10)]),
    hoogte: 0,
  };
}

/** Behuizing van een vertrekscherm. Hangt met de bovenkant op y = 0. */
function schermkast(): Meubel {
  const kast: Verf = { kleur: '#0b3b91', ruw: 0.35 };
  return {
    dichtbij: voegSamen([
      zacht([2.5, 0.8, 0.22], [0, -0.8, 0], kast, 0.03),
      ...[-0.9, 0.9].map((x) => buis(0.025, 0.42, [x, 0, 0], STAAL, 8)),
    ]),
    ver: doos([2.5, 0.8, 0.22], [0, -0.8, 0], kast),
    hoogte: 0,
  };
}

/** Behuizing van het grote bord in de hal, op twee poten. */
function halbordkast(): Meubel {
  const kast: Verf = { kleur: '#0b3b91', ruw: 0.35 };
  return {
    dichtbij: voegSamen([
      zacht([3.5, 2.06, 0.3], [0, 2.05, 0], kast, 0.04),
      ...[-1.35, 1.35].flatMap((x) => [doos([0.12, 2.05, 0.12], [x, 0, 0], DONKERSTAAL), doos([0.3, 0.025, 0.4], [x, 0, 0], DONKERSTAAL)]),
    ]),
    hoogte: 0,
  };
}

/** Bolcamera en luidspreker aan het plafond; y = 0 is het plafond. */
function plafondoog(): Meubel {
  return {
    dichtbij: voegSamen([
      draaivorm(
        [
          [0.09, 0],
          [0.09, -0.05],
          [0.07, -0.05],
          [0.066, -0.09],
          [0.04, -0.125],
          [0, -0.135],
        ],
        [0, 0, 0],
        ZWART,
        16,
      ),
      zacht([0.26, 0.16, 0.16], [0.7, -0.17, 0], WIT, 0.03),
      doos([0.22, 0.12, 0.01], [0.7, -0.15, 0.08], DONKERSTAAL),
    ]),
    ver: doos([0.2, 0.12, 0.16], [0.7, -0.15, 0], WIT),
    hoogte: 0,
    zicht: 60,
  };
}

/** Rode kast met brandslang en blusser. */
function brandkast(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.72, 0.95, 0.24], [0, 0.75, 0], ROOD, 0.02),
      doos([0.64, 0.86, 0.01], [0, 0.795, 0.122], { kleur: '#d8343f', ruw: 0.3 }),
      doos([0.03, 0.14, 0.03], [0.27, 1.15, 0.13], STAAL),
      schijf(0.11, [-0.05, 1.35, 0.129], WIT),
      schijf(0.07, [-0.05, 1.35, 0.131], ROOD),
    ]),
    voet: [0.74, 0.26],
    hoogte: 1.7,
  };
}

/** Twee stangen waar een bord aan hangt; y = 0 is de bovenkant van het bord. */
function plafondbord(): Meubel {
  return {
    dichtbij: voegSamen([stang([-0.8, 0, 0], [-0.8, 0.6, 0], 0.012, STAAL), stang([0.8, 0, 0], [0.8, 0.6, 0], 0.012, STAAL)]),
    hoogte: 0,
    zicht: 60,
  };
}

/** Lijst van een vrijstaande poster; de posters zelf komen er los in. */
function reclamezuil(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([1.3, 1.84, 0.18], [0, 0.34, 0], DONKERSTAAL, 0.05),
      doos([1.1, 0.34, 0.12], [0, 0, 0], ZWART),
      doos([1.24, 0.02, 0.4], [0, 0, 0], STAAL),
    ]),
    ver: doos([1.3, 2.18, 0.18], [0, 0, 0], DONKERSTAAL),
    voet: [1.3, 0.4],
    hoogte: 2.2,
  };
}

export const INFORMATIE = {
  infozuil: infozuil(),
  infozuilgrijs: grijzeZuil(false),
  intercomzuil: grijzeZuil(true),
  groenpaaltje: groenpaaltje(),
  kaartkast: kaartkast(),
  klokkast: klokkast(),
  schermkast: schermkast(),
  halbordkast: halbordkast(),
  plafondoog: plafondoog(),
  brandkast: brandkast(),
  plafondbord: plafondbord(),
  reclamezuil: reclamezuil(),
} satisfies Record<string, Meubel>;
