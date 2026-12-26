import type { Meubel } from '../basis/inrichting';
import { maakToeval } from '../basis/tekenvel';
import { buis, doos, draaivorm, stang, voegSamen, zacht, type Verf, type Vorm } from '../basis/vormen';
import { DONKERSTAAL, HOUT, licht, STAAL, WIT, ZWART } from './verven';

const WAREN = ['#c8553d', '#f2b134', '#4c8c6b', '#e8e2d0', '#35618f', '#b9466b', '#6a4a3a', '#8bb174', '#e07a3f'];

/** Schap vol kleurige pakjes en flessen, zonder echte merken. */
function schap(): Meubel {
  const toeval = maakToeval(33);
  const delen: Vorm[] = [doos([1.8, 2.05, 0.04], [0, 0, -0.2], { kleur: '#4d4842', ruw: 0.7 })];
  for (let laag = 0; laag < 5; laag++) {
    const y = 0.2 + laag * 0.38;
    delen.push(doos([1.8, 0.03, 0.4], [0, y, 0], HOUT));
    delen.push(doos([1.7, 0.012, 0.02], [0, y + 0.33, 0.12], licht('#fff0d0', 0.7)));
    let x = -0.84;
    while (x < 0.78) {
      const [b, h] = [0.08 + toeval() * 0.09, 0.14 + toeval() * 0.13];
      const stijl: Verf = { kleur: WAREN[Math.floor(toeval() * WAREN.length)]!, ruw: 0.5 };
      delen.push(
        toeval() > 0.6 ? buis(b / 2, h, [x + b / 2, y + 0.03, 0.04], stijl, 8) : doos([b, h, 0.2], [x + b / 2, y + 0.03, 0.04], stijl),
      );
      x += b + 0.015;
    }
  }
  return {
    dichtbij: voegSamen(delen),
    ver: voegSamen([
      doos([1.8, 2.05, 0.4], [0, 0, 0], { kleur: '#8c7a5e', ruw: 0.8 }),
      ...[0, 1, 2, 3].map((i) => doos([1.7, 0.2, 0.02], [0, 0.26 + i * 0.4, 0.2], { kleur: WAREN[i * 2]!, ruw: 0.7 })),
    ]),
    voet: [1.8, 0.44],
    hoogte: 2.05,
    zicht: 60,
  };
}

/** Toonbank met vitrine, koffiemachine en kassa. */
function toonbank(): Meubel {
  const broodjes = Array.from({ length: 9 }, (_, i) =>
    zacht([0.16, 0.07, 0.1], [-0.95 + i * 0.2, 0.99, 0.12], { kleur: i % 3 ? '#c98b4a' : '#a9652f', ruw: 0.8 }, 0.03),
  );
  return {
    dichtbij: voegSamen([
      zacht([2.8, 0.92, 0.7], [0, 0, 0], { kleur: '#34444c', ruw: 0.5 }, 0.02),
      zacht([2.9, 0.05, 0.8], [0, 0.92, 0], HOUT, 0.015),
      ...broodjes,
      doos([2.7, 0.03, 0.02], [0, 0.12, 0.355], licht('#ffd9a0', 0.8)),
      doos([2.1, 0.02, 0.36], [-0.15, 1.3, 0.12], STAAL),
      zacht([0.62, 0.44, 0.46], [-0.95, 0.97, -0.75], STAAL, 0.04),
      doos([0.5, 0.06, 0.02], [-0.95, 1.3, -0.52], ZWART),
      doos([2.8, 0.95, 0.5], [0, 0, -0.78], { kleur: '#34444c', ruw: 0.5 }),
      ...[0, 1, 2, 3, 4].map((i) => buis(0.035, 0.1, [-0.2 + i * 0.09, 0.95, -0.7], WIT, 9, 0.045)),
      doos([0.3, 0.26, 0.03], [1.12, 1.02, 0], ZWART, { draai: [12, 0, 0] }),
      doos([0.26, 0.2, 0.004], [1.12, 1.03, -0.022], licht('#bfe0ff', 0.5), { draai: [12, 0, 0] }),
      doos([0.05, 0.1, 0.05], [1.12, 0.96, 0], DONKERSTAAL),
    ]),
    ver: voegSamen([doos([2.8, 0.95, 0.7], [0, 0, 0], { kleur: '#34444c', ruw: 0.5 }), doos([2.9, 0.05, 0.8], [0, 0.92, 0], HOUT)]),
    glas: voegSamen([doos([2.1, 0.32, 0.01], [-0.15, 0.98, 0.3], { kleur: '#ffffff', ruw: 0.05 })]),
    voet: [2.9, 1.9],
    hoogte: 1.3,
    zicht: 70,
  };
}

/** Open koeling met verlichting. */
function koeling(): Meubel {
  const toeval = maakToeval(8);
  const flessen = Array.from({ length: 32 }, (_, i) =>
    buis(
      0.032,
      0.21,
      [-0.46 + (i % 8) * 0.13, 0.32 + Math.floor(i / 8) * 0.42, 0.1],
      { kleur: ['#4fa3c7', '#e8862e', '#7cb342', '#c62f3b', '#e9e4d4'][Math.floor(toeval() * 5)]!, ruw: 0.25 },
      7,
      0.02,
    ),
  );
  return {
    dichtbij: voegSamen([
      zacht([1.15, 2, 0.6], [0, 0, -0.12], { kleur: '#23282c', ruw: 0.5 }, 0.02),
      doos([1.04, 1.7, 0.02], [0, 0.22, 0.185], licht('#c4d9e6', 0.1)),
      ...[0, 1, 2, 3].map((i) => doos([1.04, 0.02, 0.16], [0, 0.3 + i * 0.42, 0.24], STAAL)),
      ...flessen.map((fles) => fles.translate(0, 0, 0.14)),
    ]),
    ver: voegSamen([
      doos([1.15, 2, 0.6], [0, 0, -0.12], { kleur: '#23282c', ruw: 0.5 }),
      doos([1.04, 1.7, 0.02], [0, 0.22, 0.19], licht('#9db8c8', 0.12)),
    ]),
    voet: [1.15, 0.74],
    hoogte: 2,
    zicht: 60,
  };
}

/** Emmers met bossen bloemen. */
function bloemen(): Meubel {
  const toeval = maakToeval(12);
  const bos = (x: number, y: number, z: number, kleur: string) => [
    buis(0.11, 0.26, [x, y, z], { kleur: '#4a4f53', ruw: 0.5, metaal: 0.5 }, 10, 0.14),
    ...Array.from({ length: 9 }, () =>
      doos(
        [0.07, 0.07, 0.07],
        [x + (toeval() - 0.5) * 0.28, y + 0.38 + toeval() * 0.16, z + (toeval() - 0.5) * 0.28],
        { kleur, ruw: 0.8 },
        { draai: [toeval() * 90, toeval() * 90, 0] },
      ),
    ),
    buis(0.13, 0.2, [x, y + 0.2, z], { kleur: '#4d7a3e', ruw: 0.9 }, 7, 0.17),
  ];
  const kleuren = ['#e4572e', '#f3a712', '#e8e1ef', '#c33c78', '#f6d743', '#8f63b8'];
  return {
    dichtbij: voegSamen([
      doos([1.7, 0.3, 0.4], [0, 0, -0.2], HOUT),
      ...kleuren.flatMap((kleur, i) => bos(((i % 3) - 1) * 0.52, i < 3 ? 0 : 0.3, i < 3 ? 0.22 : -0.2, kleur)),
    ]),
    voet: [1.75, 0.8],
    hoogte: 0.95,
    zicht: 60,
  };
}

/** Rij hanglampen boven een toonbank; y = 0 is het plafond. */
function hanglampen(): Meubel {
  const lamp = (x: number) => [
    stang([x, 0, 0], [x, -0.72, 0], 0.008, ZWART, 4),
    draaivorm(
      [
        [0.03, -0.68],
        [0.09, -0.74],
        [0.2, -0.94],
      ],
      [x, 0, 0],
      { kleur: '#22262a', ruw: 0.4 },
      14,
    ),
    draaivorm(
      [
        [0, -0.96],
        [0.07, -0.91],
        [0.06, -0.84],
      ],
      [x, 0, 0],
      licht('#ffdca6', 1.3),
      10,
    ),
  ];
  return { dichtbij: voegSamen([-0.95, 0, 0.95].flatMap(lamp)), hoogte: 0, zicht: 60 };
}

/** Lage tafel in het midden van een winkel met stapels erop. */
function presentatietafel(): Meubel {
  const toeval = maakToeval(51);
  const stapels = Array.from({ length: 15 }, (_, i) => {
    const h = 0.05 + toeval() * 0.16;
    const stijl: Verf = { kleur: WAREN[Math.floor(toeval() * WAREN.length)]!, ruw: 0.6 };
    return doos([0.2, h, 0.15], [-0.62 + (i % 5) * 0.31, 0.79, -0.26 + Math.floor(i / 5) * 0.26], stijl);
  });
  return {
    dichtbij: voegSamen([
      zacht([1.6, 0.05, 0.85], [0, 0.74, 0], HOUT, 0.015),
      zacht([1.5, 0.04, 0.75], [0, 0.22, 0], HOUT, 0.015),
      ...[-0.72, 0.72].flatMap((x) => [-0.35, 0.35].map((z) => doos([0.05, 0.74, 0.05], [x, 0, z], DONKERSTAAL))),
      ...stapels,
    ]),
    ver: voegSamen([doos([1.6, 0.05, 0.85], [0, 0.74, 0], HOUT), doos([1.4, 0.14, 0.7], [0, 0.79, 0], { kleur: WAREN[1]!, ruw: 0.7 })]),
    voet: [1.6, 0.85],
    hoogte: 1,
    zicht: 60,
  };
}

/** Paal waar je zelf afrekent, met scherm en mandje. */
function zelfscan(): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([0.5, 0.86, 0.42], [0, 0, 0], { kleur: '#e7e9e8', ruw: 0.5 }, 0.03),
      doos([0.46, 0.03, 0.4], [0, 0.86, 0], DONKERSTAAL),
      doos([0.05, 0.4, 0.05], [0, 0.88, -0.14], DONKERSTAAL),
      doos([0.36, 0.28, 0.03], [0, 1.24, -0.1], ZWART, { draai: [-14, 0, 0] }),
      doos([0.32, 0.24, 0.004], [0, 1.243, -0.082], licht('#cfe9ff', 0.6), { draai: [-14, 0, 0] }),
    ]),
    voet: [0.5, 0.42],
    hoogte: 1.4,
    zicht: 50,
  };
}

/** Wand met verlichte luikjes met snacks. */
function automatiekwand(): Meubel {
  const luikjes = Array.from({ length: 24 }, (_, i) => {
    const [x, y] = [-0.48 + (i % 4) * 0.32, 0.62 + Math.floor(i / 4) * 0.25];
    return [
      doos([0.27, 0.2, 0.01], [x, y, 0.2], licht('#ffd9a0', 0.55)),
      zacht([0.16, 0.05, 0.03], [x, y + 0.035, 0.212], { kleur: i % 3 ? '#8a5226' : '#b9772f', ruw: 0.8 }, 0.012),
      doos([0.02, 0.05, 0.03], [x + 0.115, y + 0.07, 0.215], STAAL),
    ];
  });
  return {
    dichtbij: voegSamen([zacht([1.3, 2.35, 0.4], [0, 0, 0], { kleur: '#c9ccca', ruw: 0.35, metaal: 0.5 }, 0.02), ...luikjes.flat()]),
    ver: voegSamen([doos([1.3, 2.35, 0.4], [0, 0, 0], STAAL), doos([1.2, 1.45, 0.01], [0, 0.62, 0.205], licht('#d9a866', 0.4))]),
    voet: [1.3, 0.4],
    hoogte: 2.35,
    zicht: 70,
  };
}

export const WINKELWAAR = {
  schap: schap(),
  toonbank: toonbank(),
  koeling: koeling(),
  bloemen: bloemen(),
  hanglampen: hanglampen(),
  presentatietafel: presentatietafel(),
  zelfscan: zelfscan(),
  automatiekwand: automatiekwand(),
} satisfies Record<string, Meubel>;
