import type { Gezicht } from '../../wereld/typen';

/** Ogen open, mond open, mondhoeken omhoog, wenkbrauwen omhoog, wenkbrauwen boos (+) of verdrietig (-). */
export type Mimiek = readonly [ogen: number, open: number, krul: number, omhoog: number, schuin: number];

export const MIMIEK: Record<Gezicht, Mimiek> = {
  neutraal: [0.86, 0, 0.2, 0, 0],
  blij: [0.8, 0.36, 1, 0.3, -0.1],
  verbaasd: [1.12, 0.62, -0.05, 1.2, -0.15],
  boos: [0.68, 0, -0.55, -0.6, 1.1],
  verdrietig: [0.64, 0, -0.8, 0.35, -1.1],
};

/** Ooglid: 1 is open. Knippert om de paar seconden, soms twee keer. */
export function knipper(tijd: number, eigen: number): number {
  const om = 3.1 + eigen * 2.3;
  const nu = (tijd + eigen * 40) % om;
  const dubbel = Math.floor((tijd + eigen * 40) / om) % 4 === 0;
  const dicht = (begin: number) => Math.max(0, 1 - Math.abs(nu - begin) / 0.085);
  return 1 - Math.min(1, 1.5 * Math.max(dicht(0.1), dubbel ? dicht(0.38) : 0));
}

/** Mond tijdens het praten: lettergrepen met af en toe een adempauze. */
export function spraak(tijd: number, eigen: number): number {
  const pauze = Math.sin(tijd * 1.15 + eigen * 9) > -0.75 ? 1 : 0;
  const greep = Math.abs(Math.sin(tijd * 9.3 + eigen * 5)) * (0.55 + 0.45 * Math.sin(tijd * 4.1 + eigen * 3));
  return pauze * (0.08 + 0.62 * greep);
}
