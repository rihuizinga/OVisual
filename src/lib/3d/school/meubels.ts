import { buis, doos, draaivorm, schijf, stang, zacht, type Verf, type Vorm } from '../station/basis/vormen';
import type { Bouw } from './bouw';
import { STAAL, WIT } from './muren';
import { CHROOM, EIK, lak, stoel } from './stoelen';

export { kruk, stoel } from './stoelen';
export { groen, palm, plant } from './planten';

const TAU = Math.PI * 2;
const KWART = Math.PI / 2;
export const ROOD = '#8f2430';
const KAFTEN = [ROOD, '#da8a29', '#81a530', '#204a88', '#13716f', '#efe9da', '#a84529', '#3c3f46', '#c9bfa6'];
const ANTRACIET: Verf = { kleur: '#23262e', ruw: 0.45 };
const SCHERM: Verf = { kleur: '#9cc4d8', ruw: 0.2, gloed: 0.25 };

function schooltafel(): Vorm[] {
  const poot: Verf = { kleur: ROOD, ruw: 0.4, metaal: 0.2 };
  const delen = [zacht([0.6, 0.022, 1.35], [0, 0.735, 0], { kleur: '#f1efe8', ruw: 0.35 }, 0.01), doos([0.605, 0.012, 1.355], [0, 0.738,
    0], EIK)];
  for (const z of [-0.56, 0.56]) {
    delen.push(stang([0, 0.05, z], [0, 0.72, z], 0.024, poot, 8), zacht([0.56, 0.035, 0.05], [0, 0.01, z], poot, 0.012), zacht([0.5,
      0.03, 0.05], [0, 0.705, z], poot, 0.01));
    for (const x of [-0.25, 0.25]) delen.push(buis(0.018, 0.012, [x, 0, z], ANTRACIET, 8));
  }
  delen.push(stang([0, 0.66, -0.56], [0, 0.66, 0.56], 0.016, poot, 6));
  return delen;
}

/** Schooltafel voor twee, met de stoelen aan de kant van +x. */
export function bank(b: Bouw, x: number, z: number, laptop = false) {
  b.blok(x, 0.74, z, 0.6, 0.05, 1.35, 'geen' + WIT, true);
  b.vorm('schooltafel', schooltafel, x, 0, z);
  b.blok(x, 0.011, z, 0.9, 0.002, 1.6, 'schaduw');
  for (const kant of [-0.33, 0.33]) stoel(b, x + 0.55, z + kant);
  if (laptop) computer(b, x - 0.02, z + 0.33);
  else b.blok(x + 0.05, 0.765, z - 0.3, 0.21, 0.012, 0.3, KAFTEN[Math.abs(Math.round(x * 3 + z)) % 9]!, false, 0.2);
}

/** Open laptop; het scherm kijkt naar +x. */
export function computer(b: Bouw, x: number, z: number, ry = 0) {
  b.vorm('laptop', () => [
    zacht([0.24, 0.016, 0.34], [0, 0.76, 0], ANTRACIET, 0.006), doos([0.1, 0.002, 0.3], [-0.05, 0.777, 0], { kleur: '#0f1114', ruw: 0.7 }),
    doos([0.06, 0.002, 0.1], [0.07, 0.777, 0], { kleur: '#3a3e46', ruw: 0.3 }),
    doos([0.012, 0.22, 0.34], [-0.145, 0.88, 0], ANTRACIET, { draai: [0, 0, 14] }), doos([0.002, 0.19, 0.31], [-0.137, 0.883, 0], SCHERM,
      { draai: [0, 0, 14] }),
  ], x, 0, z, ry);
}

/** Ronde schijf of zuil. */
export function rond(b: Bouw, x: number, y: number, z: number, straal: number, dik: number, kleur: string, vast = true) {
  for (const hoek of [0, KWART / 2]) b.blok(x, y, z, straal * 1.76, dik, straal * 1.76, 'geen' + (kleur[0] === '#' ? kleur : '#b0aa9a'),
    vast, hoek);
  const zijden = straal > 1 ? 56 : 28;
  b.vorm(['rond', straal, dik, kleur].join(), () => [buis(straal, dik, [0, -dik / 2, 0], lak(kleur), zijden)], x, y, z);
}

export function rondeTafel(b: Bouw, x: number, z: number, blad = WIT, stoelen: readonly string[] = ['#33373d'], straal = 0.6) {
  for (const hoek of [0, KWART / 2]) b.blok(x, 0.74, z, straal * 1.76, 0.05, straal * 1.76, 'geen' + blad, true, hoek);
  b.vorm(['rondetafel', blad, straal].join(), () => [
    draaivorm([[0, 0.725], [straal - 0.03, 0.725], [straal, 0.737], [straal, 0.748], [straal - 0.008, 0.755], [0, 0.755]], [0, 0, 0],
      lak(blad, 0.3), 36),
    buis(0.035, 0.7, [0, 0.02, 0], ANTRACIET, 12), draaivorm([[0, 0.05], [0.05, 0.045], [0.25, 0.02], [0.26, 0], [0, 0]], [0, 0, 0],
      ANTRACIET, 24),
    buis(0.16, 0.012, [0, 0.713, 0], ANTRACIET, 16),
  ], x, 0, z);
  b.blok(x, 0.011, z, straal * 2.1, 0.002, straal * 2.1, 'schaduw');
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4 + 0.6;
    stoel(b, x + Math.cos(a) * (straal + 0.32), z - Math.sin(a) * (straal + 0.32), a, stoelen[i % stoelen.length]!, '#9da1a4');
  }
}

/** Houten picknicktafel met banken, zoals in de hal met de planten. */
export function picknick(b: Bouw, x: number, z: number, lang = 3, ry = 0) {
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  b.blok(x, 0.74, z, lang, 0.06, 0.85, 'geen#c98f2e', true, ry);
  for (const kant of [-1, 1]) b.blok(x + kant * 0.8 * s, 0.44, z + kant * 0.8 * c, lang, 0.05, 0.34, 'geen#c98f2e', true, ry);
  for (let i = -2; i <= 2; i++) b.blok(x + i * 0.17 * s, 0.745, z + i * 0.17 * c, lang, 0.045, 0.158, 'hout', false, ry);
  for (const kant of [-1, 1]) for (const d of [-0.085, 0.085]) {
    b.blok(x + (kant * 0.8 + d) * s, 0.445, z + (kant * 0.8 + d) * c, lang, 0.045, 0.158, 'hout', false, ry);
  }
  b.vorm('picknick' + lang, () => [-1, 1].flatMap((kant) => {
    const op = kant * (lang / 2 - 0.35);
    const staal: Verf = { kleur: STAAL, ruw: 0.5, metaal: 0.4 };
    return [
      stang([op, 0, -0.62], [op, 0.72, -0.2], 0.026, staal, 8), stang([op, 0, 0.62], [op, 0.72, 0.2], 0.026, staal, 8),
      stang([op, 0.4, -0.95], [op, 0.4, 0.95], 0.024, staal, 8), stang([op, 0.7, -0.38], [op, 0.7, 0.38], 0.022, staal, 8),
    ];
  }), x, 0, z, ry);
  b.blok(x, 0.011, z, lang + 0.2, 0.002, 2.1, 'schaduw', false, ry);
}

/** Zachte ronde bank met een gat in het midden. */
export function zitring(b: Bouw, x: number, z: number, kleur = '#2f8f4e', straal = 0.95) {
  for (const hoek of [0, KWART / 2]) b.blok(x, 0.23, z, straal * 2.2, 0.42, straal * 2.2, 'geen' + kleur, true, hoek);
  b.vorm(['zitring', kleur, straal].join(), () => {
    const [bin, buit] = [straal - 0.28, straal + 0.28];
    const rand = [[bin, 0.08], [bin, 0.38], [bin + 0.05, 0.45], [bin + 0.14, 0.47], [buit - 0.14, 0.47], [buit - 0.05, 0.45], [buit,
      0.38], [buit, 0.08]] as const;
    return [
      draaivorm(rand.toReversed(), [0, 0, 0], { kleur, ruw: 0.85 }, 40),
      draaivorm([[buit - 0.06, 0.1], [buit - 0.06, 0], [bin + 0.06, 0], [bin + 0.06, 0.1]].map(([r, h]) => [r!, h!] as const), [0, 0, 0],
        ANTRACIET, 32),
    ];
  }, x, 0, z);
  b.blok(x, 0.011, z, straal * 3, 0.002, straal * 3, 'schaduw');
}

/** Open boekenkast langs x, met de ruggen naar +z. Boeken verschillen in dikte en hoogte, en soms leunt er een. */
export function boekenkast(b: Bouw, x: number, z: number, breed: number, planken = 4, kleur = WIT) {
  const hoog = planken * 0.4 + 0.06;
  b.blok(x, hoog / 2, z - 0.15, breed, hoog, 0.03, kleur);
  for (let i = 0; i <= planken; i++) b.blok(x, 0.03 + i * 0.4, z, breed, 0.028, 0.34, kleur, i === 1);
  const vakken = Math.round(breed);
  for (let i = 0; i <= vakken; i++) b.blok(x - breed / 2 + i * breed / vakken, hoog / 2, z, 0.028, hoog, 0.34, kleur);
  for (let i = 0; i < planken; i++) for (let vak = 0; vak < vakken; vak++) {
    const zaad = (Math.abs(Math.round(x * 3 + z * 7)) + i * 5 + vak * 3) % 5;
    b.vorm('boeken' + zaad, () => boekenrij(zaad), x - breed / 2 + (vak + 0.5) * breed / vakken, 0.045 + i * 0.4, z + 0.02);
  }
}

function boekenrij(zaad: number): Vorm[] {
  const delen: Vorm[] = [];
  let op = -0.47;
  for (let j = 0; op < 0.3 - zaad * 0.07; j++) {
    const k = j * 7 + zaad * 11;
    const [dik, h, diep] = [0.022 + (k % 5) * 0.008, 0.2 + (k * 3 % 7) * 0.018, 0.16 + (k % 4) * 0.02];
    const stijl: Verf = { kleur: KAFTEN[(k * 5) % 9]!, ruw: 0.6 };
    delen.push(doos([dik, h, diep], [op + dik / 2, 0, 0.1 - diep / 2], stijl));
    if (k % 3 === 0) delen.push(doos([dik * 0.7, 0.03, 0.002], [op + dik / 2, h * 0.7, 0.101], { kleur: '#efe9da', ruw: 0.6 }));
    op += dik + 0.002;
  }
  delen.push(doos([0.03, 0.24, 0.17], [op + 0.06, 0.118, 0.01], { kleur: KAFTEN[(zaad * 2 + 1) % 9]!, ruw: 0.6 }, { draai: [0, 0, 17] }));
  return delen;
}

/** Whiteboard met een digitaal bord ernaast, aan een muur links van je. */
export function schoolbord(b: Bouw, x: number, z: number, regel: string) {
  b.vorm('schoolbord', () => {
    const rand: Verf = { kleur: '#a6abaf', ruw: 0.35, metaal: 0.7 };
    const delen = [
      zacht([0.03, 1.22, 1.9], [0.03, 1.09, -0.9], rand, 0.01), doos([0.01, 1.16, 1.84], [0.046, 1.12, -0.9], { kleur: '#f6f7f5',
        ruw: 0.15 }),
      zacht([0.07, 0.02, 1.5], [0.07, 1.08, -0.9], rand, 0.008), zacht([0.08, 1.08, 1.74], [0.05, 1.16, 1], ANTRACIET, 0.02),
      doos([0.004, 0.96, 1.62], [0.092, 1.22, 1], { kleur: '#a9d0e2', ruw: 0.2, gloed: 0.3 }),
    ];
    for (const [i, kleur] of ['#1c4fa0', '#b3262c', '#1d1f22'].entries()) delen.push(stang([0.08, 1.11, -1.4 + i * 0.16], [0.08, 1.11,
      -1.28 + i * 0.16], 0.008, lak(kleur), 6));
    return delen;
  }, x, 0, z);
  b.tekst(x + 0.055, 1.95, z - 0.9, 1.6, 0.24, regel, '#25603f', '#f6f7f5', KWART);
  klok(b, x + 0.02, 2.72, z - 0.9, KWART);
}

/** Ronde stationsachtige wandklok die naar voren kijkt. */
export function klok(b: Bouw, x: number, y: number, z: number, ry = 0) {
  b.vorm('klok', () => [
    buis(0.18, 0.04, [0, 0, 0], ANTRACIET, 32).rotateX(KWART).translate(0, 0, 0), schijf(0.16, [0, 0, 0.042], { kleur: '#fafaf7',
      ruw: 0.4 }, 32),
    ...Array.from({ length: 12 }, (_, i) => doos([0.008, i % 3 ? 0.018 : 0.03, 0.002], [Math.sin(i * TAU / 12) * 0.14,
      Math.cos(i * TAU / 12) * 0.14, 0.044], ANTRACIET, { draai: [0, 0, -i * 30] })),
    doos([0.014, 0.1, 0.002], [0.035, 0.03, 0.046], ANTRACIET, { draai: [0, 0, -52] }), doos([0.009, 0.14, 0.002], [-0.01, 0.065, 0.048],
      ANTRACIET, { draai: [0, 0, 8] }),
  ], x, y, z, ry);
}

/** Leuning van glas met een houten rand, langs x. */
export function leuning(b: Bouw, x1: number, x2: number, y: number, z: number, ry = 0) {
  const [x, lang] = [(x1 + x2) / 2, Math.abs(x2 - x1)];
  const draai = ry ? KWART : 0;
  b.blok(x, y + 0.5, z, lang, 0.9, 0.012, 'glas', false, draai);
  const naam = 'leuning' + lang.toFixed(2);
  b.vorm(naam, () => {
    const delen = [stang([-lang / 2, 1.02, 0], [lang / 2, 1.02, 0], 0.026, EIK, 10), stang([-lang / 2, 0.06, 0], [lang / 2, 0.06, 0],
      0.014, CHROOM, 6)];
    const n = Math.max(1, Math.round(lang / 1.4));
    for (let i = 0; i <= n; i++) {
      const op = -lang / 2 + i * lang / n;
      delen.push(stang([op, 0, 0.03], [op, 1, 0.03], 0.017, CHROOM, 7), buis(0.04, 0.012, [op, 0, 0.03], CHROOM, 10));
    }
    return delen;
  }, x, y, z, draai);
}

/** Ronde hanglamp met een kap. */
export function hanglamp(b: Bouw, x: number, y: number, z: number, plafond: number, kleur = '#2a2d31', straal = 0.28) {
  b.vorm(['hanglamp', kleur, straal, (plafond - y).toFixed(1)].join(), () => [
    stang([0, 0.1, 0], [0, plafond - y, 0], 0.006, ANTRACIET, 4), buis(0.05, 0.03, [0, plafond - y - 0.03, 0], ANTRACIET, 12),
    draaivorm([[straal, -0.06], [straal * 0.92, 0.02], [straal * 0.55, 0.1], [0.04, 0.14], [0.02, 0.16]], [0, 0, 0], lak(kleur, 0.35), 24),
    buis(straal * 0.8, 0.01, [0, -0.05, 0], { kleur: '#ffe7bd', ruw: 0.6, gloed: 1 }, 20),
  ], x, y, z);
}
