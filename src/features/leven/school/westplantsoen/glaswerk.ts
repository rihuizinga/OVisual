import { buis, doos, draaivorm, stang, zacht, type Verf, type Vorm } from '@/lib/3d/station/basis/vormen';

const GLAS: Verf = { kleur: '#dfe9ea', ruw: 0.05, metaal: 0.1 };
const WIT: Verf = { kleur: '#e9e9e4', ruw: 0.35 };
const ZWART: Verf = { kleur: '#1b1d20', ruw: 0.4 };
const STAAL: Verf = { kleur: '#b3b8bb', ruw: 0.25, metaal: 0.85 };

/** Microscoop: een voet, een gebogen arm, een tafel met klemmen en twee oculairs. */
export const microscoop = (): Vorm[] => [
  zacht([0.2, 0.045, 0.26], [0, 0, 0], WIT, 0.02), zacht([0.07, 0.3, 0.07], [0, 0.04, -0.09], WIT, 0.025), zacht([0.08, 0.07, 0.2], [0,
    0.3, -0.03], WIT, 0.03),
  doos([0.16, 0.014, 0.15], [0, 0.15, 0.03], ZWART), buis(0.03, 0.02, [0, 0.045, 0.04], { kleur: '#fff3dc', gloed: 0.8 }, 16),
  buis(0.03, 0.03, [0, 0.27, 0.04], ZWART, 16), ...[-0.014, 0.014].map((x) => buis(0.01, 0.07, [x, 0.2, 0.04], STAAL, 10)),
  ...[-0.03, 0.03].map((x) => stang([x, 0.35, -0.01], [x, 0.45, -0.09], 0.016, ZWART, 12)),
  ...[-0.05, 0.05].map((x) => buis(0.028, 0.02, [0, 0, 0], ZWART, 16).rotateZ(Math.PI / 2).translate(x, 0.13, -0.09)),
];

/** Rekje met zes reageerbuizen met gekleurde vloeistof. */
export const reageerbuizen = (): Vorm[] => [
  ...[0, 0.08].map((y) => zacht([0.42, 0.014, 0.1], [0, y, 0], { kleur: '#3574c4', ruw: 0.4 }, 0.004)),
  ...[-0.2, 0.2].map((x) => zacht([0.014, 0.09, 0.1], [x, 0, 0], { kleur: '#3574c4', ruw: 0.4 }, 0.004)),
  ...['#d4307a', '#e0a020', '#3a9a5a', '#2a62c0', '#d4307a', '#8a4ab0'].flatMap((kleur, i) => [
    draaivorm([[0, 0], [0.01, 0.005], [0.012, 0.02], [0.012, 0.07], [0, 0.07]], [-0.16 + i * 0.064, 0.012, 0], { kleur, ruw: 0.1 }, 12),
    buis(0.0125, 0.085, [-0.16 + i * 0.064, 0.082, 0], GLAS, 12),
  ]),
];

/** Vijf flessen met een blauwe schroefdop. */
export const flessen = (): Vorm[] => Array.from({ length: 5 }, (_, i) => [
  draaivorm([[0, 0], [0.038, 0], [0.04, 0.01], [0.04, 0.11], [0.018, 0.145], [0.018, 0.16], [0, 0.16]], [-0.2 + i * 0.1, 0, 0], GLAS, 18),
  buis(0.0405, 0.05, [-0.2 + i * 0.1, 0.035, 0], { kleur: '#f4f3ee', ruw: 0.6 }, 18), buis(0.022, 0.028, [-0.2 + i * 0.1, 0.158, 0],
    { kleur: '#2340b4', ruw: 0.35 }, 16),
]).flat();

export const beker = (kleur: string): Vorm[] => [
  buis(0.036, 0.045, [0, 0.002, 0], { kleur, ruw: 0.1 }, 20), draaivorm([[0.038, 0], [0.039, 0.095], [0.043, 0.1], [0.036, 0.095],
    [0.036, 0.045]], [0, 0, 0], GLAS, 20),
];

export const brander = (): Vorm[] => [
  draaivorm([[0, 0], [0.05, 0], [0.05, 0.012], [0.014, 0.03], [0.012, 0.16], [0, 0.16]], [0, 0, 0], STAAL, 18), stang([0, 0.035, 0],
    [0.16, 0.012, 0.05], 0.007, { kleur: '#c8641e', ruw: 0.7 }, 7),
  draaivorm([[0, 0], [0.011, 0.02], [0.009, 0.05], [0, 0.11]], [0, 0.16, 0], { kleur: '#7fb4ff', gloed: 1 }, 12),
];
