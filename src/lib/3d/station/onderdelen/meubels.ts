import type { Meubel } from '../basis/inrichting';
import { buis, doos, draaivorm, profiel, schijf, stang, voegSamen, zacht, type Verf } from '../basis/vormen';
import { BLAUW, DONKERHOUT, DONKERSTAAL, HOUT, STAAL, WIT, ZWART } from './verven';

const drieZitjes = (tussen: number, y: number, z: number) => [-tussen, 0, tussen].map((x) => ({ x, y, z }));

/** Houten bank met rugleuning, zoals die op veel perrons staat. */
function houtenBank(): Meubel {
  const zitting = [0, 1, 2, 3].map((i) => zacht([1.95, 0.045, 0.1], [0, 0.43, -0.13 + i * 0.115], i % 2 ? DONKERHOUT : HOUT, 0.015));
  const rug = [0, 1, 2].map((i) =>
    zacht([1.95, 0.1, 0.035], [0, 0.6 + i * 0.13, -0.235 - i * 0.035], i % 2 ? HOUT : DONKERHOUT, 0.012, { draai: [-14, 0, 0] }),
  );
  const poten = [-0.78, 0.78].flatMap((x) => [
    doos([0.06, 0.4, 0.07], [x, 0, 0.12], DONKERSTAAL),
    doos([0.06, 0.4, 0.07], [x, 0, -0.14], DONKERSTAAL),
    doos([0.06, 0.035, 0.52], [x, 0.395, 0.03], DONKERSTAAL),
    stang([x, 0.4, -0.18], [x, 0.93, -0.33], 0.024, DONKERSTAAL),
    doos([0.16, 0.012, 0.42], [x, 0, 0], DONKERSTAAL),
  ]);
  const leuningen = [-0.33, 0.33].flatMap((x) => [
    stang([x, 0.46, 0.2], [x, 0.66, 0.2], 0.014, STAAL),
    stang([x, 0.66, 0.2], [x, 0.66, -0.2], 0.018, STAAL),
  ]);
  return {
    dichtbij: voegSamen([...zitting, ...rug, ...poten, ...leuningen]),
    ver: voegSamen([
      doos([1.95, 0.05, 0.46], [0, 0.42, 0.04], HOUT),
      doos([1.95, 0.36, 0.04], [0, 0.56, -0.27], DONKERHOUT),
      doos([0.06, 0.42, 0.4], [-0.78, 0, 0], DONKERSTAAL),
      doos([0.06, 0.42, 0.4], [0.78, 0, 0], DONKERSTAAL),
    ]),
    voet: [1.95, 0.62],
    hoogte: 0.95,
    zitjes: drieZitjes(0.65, 0.47, 0.02),
  };
}

const SCHAAL: Verf = { kleur: '#40474d', ruw: 0.38, metaal: 0.55 };

/** Vier stalen kuipjes op één balk. */
function stalenBank(): Meubel {
  const kuip = (x: number) =>
    profiel(
      [
        [0.24, 0.42],
        [0.2, 0.455],
        [-0.12, 0.425],
        [-0.19, 0.46],
        [-0.31, 0.86],
        [-0.335, 0.86],
        [-0.215, 0.43],
        [-0.12, 0.4],
        [0.2, 0.43],
      ],
      0.5,
      [x, 0, 0],
      SCHAAL,
    );
  const xs = [-0.84, -0.28, 0.28, 0.84];
  return {
    dichtbij: voegSamen([
      ...xs.map(kuip),
      doos([2.2, 0.06, 0.08], [0, 0.34, -0.02], STAAL),
      ...[-0.7, 0.7].flatMap((x) => [doos([0.08, 0.34, 0.08], [x, 0, -0.02], STAAL), doos([0.1, 0.02, 0.5], [x, 0, 0], STAAL)]),
      ...[-0.56, 0, 0.56].map((x) => doos([0.035, 0.03, 0.34], [x, 0.62, 0], STAAL)),
      ...[-0.56, 0, 0.56].map((x) => doos([0.03, 0.2, 0.03], [x, 0.43, -0.12], STAAL)),
    ]),
    ver: voegSamen([
      doos([2.2, 0.05, 0.46], [0, 0.4, 0], SCHAAL),
      doos([2.2, 0.42, 0.04], [0, 0.45, -0.26], SCHAAL),
      doos([1.5, 0.38, 0.08], [0, 0, 0], STAAL),
    ]),
    voet: [2.25, 0.62],
    hoogte: 0.88,
    zitjes: xs.map((x) => ({ x, y: 0.46, z: 0 })),
  };
}

const ZILVER: Verf = { kleur: '#b4babe', ruw: 0.32, metaal: 0.35 };

/** Zilverkleurige bank van metalen spijlen, met armleuningen en schuine poten; van een foto van de eigenaar, de maten zijn geschat. */
function spijlenbank(): Meubel {
  const xs = [-0.84, -0.28, 0.28, 0.84];
  const steunen = [-1.12, 0, 1.12];
  return {
    dichtbij: voegSamen([
      ...[0, 1, 2, 3, 4].map((i) => doos([2.24, 0.022, 0.05], [0, 0.44, 0.2 - i * 0.09], ZILVER)),
      ...[0, 1, 2, 3].map((i) => doos([2.24, 0.05, 0.022], [0, 0.55 + i * 0.09, -0.23 - i * 0.025], ZILVER)),
      ...steunen.flatMap((x) => [
        stang([x, 0.43, 0.22], [x, 0.43, -0.2], 0.018, ZILVER),
        stang([x, 0.43, -0.2], [x, 0.9, -0.33], 0.018, ZILVER),
        stang([x, 0.64, 0.2], [x, 0.64, -0.26], 0.018, ZILVER),
        stang([x, 0.44, 0.2], [x, 0.64, 0.2], 0.014, ZILVER),
      ]),
      ...[-0.8, 0.8].flatMap((x) => [
        stang([x, 0.43, 0], [x, 0.01, 0.24], 0.022, ZILVER),
        stang([x, 0.43, 0], [x, 0.01, -0.24], 0.022, ZILVER),
      ]),
    ]),
    ver: voegSamen([
      doos([2.24, 0.03, 0.44], [0, 0.43, 0.02], ZILVER),
      doos([2.24, 0.36, 0.03], [0, 0.52, -0.28], ZILVER),
      ...[-0.8, 0.8].map((x) => doos([0.04, 0.43, 0.3], [x, 0, 0], ZILVER)),
    ]),
    // Met beenruimte: anders loopt iedereen vlak langs de knieën van wie er zit.
    voet: [2.3, 0.8],
    hoogte: 0.9,
    zitjes: xs.map((x) => ({ x, y: 0.46, z: 0 })),
  };
}

/** Ronde of lange bank zonder rug: steen met een houten zitting. */
function steenbank(): Meubel {
  const steen: Verf = { kleur: '#c9c6be', ruw: 0.5 };
  return {
    dichtbij: voegSamen([
      zacht([2.6, 0.38, 0.5], [0, 0.04, 0], steen, 0.05),
      doos([2.5, 0.05, 0.42], [0, 0, 0], ZWART),
      ...[0, 1, 2, 3].map((i) => zacht([2.5, 0.04, 0.1], [0, 0.425, -0.165 + i * 0.11], i % 2 ? HOUT : DONKERHOUT, 0.012)),
    ]),
    ver: voegSamen([doos([2.6, 0.42, 0.5], [0, 0, 0], steen), doos([2.5, 0.04, 0.44], [0, 0.42, 0], HOUT)]),
    voet: [2.6, 0.5],
    hoogte: 0.47,
    zitjes: drieZitjes(0.85, 0.47, 0),
  };
}

/** Schuine beugel om even tegen te leunen. */
function leunbeugel(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([1.7, 0.16, 0.05], [0, 0.82, 0], HOUT, 0.015, { draai: [-28, 0, 0] }),
      zacht([1.7, 0.1, 0.05], [0, 0.98, -0.1], HOUT, 0.015, { draai: [-14, 0, 0] }),
      ...[-0.62, 0.62].flatMap((x) => [
        doos([0.06, 0.95, 0.06], [x, 0, -0.1], DONKERSTAAL),
        doos([0.14, 0.015, 0.3], [x, 0, -0.06], DONKERSTAAL),
      ]),
    ]),
    voet: [1.7, 0.35],
    hoogte: 1.05,
  };
}

/** Drie bakken naast elkaar: papier, plastic en rest, elk met een eigen kleur en opening. */
function afvaleiland(): Meubel {
  const kast: Verf = { kleur: '#4b5257', ruw: 0.4, metaal: 0.4 };
  const kleuren = ['#2f6fc4', '#f08a24', '#8c9196'];
  const bak = (kleur: string, i: number) => {
    const x = (i - 1) * 0.47;
    const band: Verf = { kleur, ruw: 0.45 };
    return [
      zacht([0.45, 1.02, 0.46], [x, 0.05, 0], kast, 0.03),
      doos([0.45, 0.2, 0.012], [x, 0.8, 0.228], band),
      schijf(0.075, [x, 0.9, 0.238], ZWART),
      doos([0.36, 0.55, 0.01], [x, 0.14, 0.228], { kleur: '#5b6369', ruw: 0.4, metaal: 0.4 }),
      doos([0.03, 0.1, 0.02], [x + 0.13, 0.4, 0.234], STAAL),
      doos([0.45, 0.025, 0.46], [x, 1.07, 0], band),
    ];
  };
  return {
    dichtbij: voegSamen([...kleuren.flatMap(bak), doos([1.34, 0.05, 0.38], [0, 0, 0], ZWART)]),
    ver: voegSamen([
      doos([1.4, 1.08, 0.46], [0, 0, 0], kast),
      ...kleuren.map((kleur, i) => doos([0.45, 0.2, 0.012], [(i - 1) * 0.47, 0.8, 0.23], { kleur, ruw: 0.45 })),
    ]),
    voet: [1.42, 0.48],
    hoogte: 1.1,
  };
}

/** Losse ronde afvalbak. */
function afvalbak(): Meubel {
  return {
    dichtbij: voegSamen([
      buis(0.21, 0.82, [0, 0.05, 0], DONKERSTAAL, 18),
      buis(0.18, 0.05, [0, 0, 0], ZWART, 14),
      draaivorm(
        [
          [0.225, 0],
          [0.225, 0.05],
          [0.12, 0.1],
          [0.1, 0.1],
          [0.1, 0.02],
        ],
        [0, 0.87, 0],
        BLAUW,
        18,
      ),
      buis(0.1, 0.01, [0, 0.9, 0], ZWART, 14),
    ]),
    ver: buis(0.21, 0.95, [0, 0, 0], DONKERSTAAL, 8),
    voet: [0.44, 0.44],
    hoogte: 0.97,
  };
}

/** Zitplek met tafeltje bij de koffie. */
function cafetafel(): Meubel {
  const kruk = (x: number, z: number) => [
    buis(0.17, 0.035, [x, 0.72, z], HOUT, 16),
    buis(0.02, 0.72, [x, 0, z], DONKERSTAAL, 8),
    buis(0.17, 0.015, [x, 0, z], DONKERSTAAL, 14),
  ];
  return {
    dichtbij: voegSamen([
      buis(0.34, 0.03, [0, 1.05, 0], WIT, 24),
      buis(0.03, 1.05, [0, 0, 0], DONKERSTAAL, 10),
      buis(0.24, 0.02, [0, 0, 0], DONKERSTAAL, 20),
      ...kruk(-0.62, 0.1),
      ...kruk(0.62, -0.1),
      buis(0.035, 0.09, [0.1, 1.08, 0.08], WIT, 10, 0.045),
    ]),
    voet: [1.5, 0.68],
    hoogte: 1.1,
    zicht: 70,
  };
}

export const MEUBELS = {
  houtenBank: houtenBank(),
  stalenBank: stalenBank(),
  spijlenbank: spijlenbank(),
  steenbank: steenbank(),
  leunbeugel: leunbeugel(),
  afvaleiland: afvaleiland(),
  afvalbak: afvalbak(),
  cafetafel: cafetafel(),
} satisfies Record<string, Meubel>;
