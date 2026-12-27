import type { Verf } from '../../station/basis/vormen';

/** Een deel met `gloed` -1 krijgt de lakkleur van de auto zelf; zie `autostof.ts`. */
export const LAK: Verf = { kleur: '#ffffff', ruw: 0.3, metaal: 0.25, gloed: -1 };
export const VERF = {
  glas: { kleur: '#0e1417', ruw: 0.06, metaal: 0.1 },
  donker: { kleur: '#1b1d1f', ruw: 0.75 },
  kier: { kleur: '#0c0d0e', ruw: 0.9 },
  band: { kleur: '#17181a', ruw: 0.92 },
  velg: { kleur: '#a7adb2', ruw: 0.35, metaal: 0.6 },
  // De gloed zegt welke lamp het is: de helft voor koplampen, een kwart voor achterlichten.
  koplamp: { kleur: '#e9f0f4', ruw: 0.12, metaal: 0.2, gloed: 0.5 },
  achterlicht: { kleur: '#8c0d12', ruw: 0.2, gloed: 0.25 },
  oranje: { kleur: '#c8701a', ruw: 0.25 },
  plaat: { kleur: '#f2b705', ruw: 0.5 },
  paal: { kleur: '#e4e7e8', ruw: 0.45 },
  groen: { kleur: '#3c9d57', ruw: 0.5 },
} satisfies Record<string, Verf>;
