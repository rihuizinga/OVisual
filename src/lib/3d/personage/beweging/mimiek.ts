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

/** Wat er nu op iemands gezicht te zien is. */
export interface Gezichtstand {
  mimiek: Float32Array;
  tijd: number;
  eigen: number;
  /** Hoe ver het hoofd al gedraaid is. */
  blik: number;
}

/** Schrijft ogen, mond en wenkbrauwen, en waar de ogen heen gaan: opzij, en omlaag naar een telefoon. */
export function schrijfGezicht(
  { mimiek, tijd, eigen, blik }: Gezichtstand, h: { gezicht?: Gezicht; blik?: number }, praten: number, leest: number,
  uit: Float32Array, begin: number, sec: number,
) {
  const doel = MIMIEK[h.gezicht ?? 'neutraal'];
  const deel = Math.min(1, sec * 8);
  for (let i = 0; i < 5; i++) mimiek[i]! += (doel[i]! - mimiek[i]!) * deel;
  const praat = praten > 0 ? spraak(tijd, eigen) * praten : 0;
  uit[begin] = mimiek[0]! * knipper(tijd, eigen);
  uit[begin + 1] = Math.max(mimiek[1]!, praat);
  uit[begin + 2] = mimiek[2]!;
  uit[begin + 3] = mimiek[3]! + praat * 0.3;
  uit[begin + 4] = mimiek[4]!;
  const zoek = Math.sin(Math.floor(tijd * 0.7 + eigen * 9) * 12.9) * 0.35;
  uit[begin + 5] = Math.min(1, Math.max(-1, ((h.blik ?? 0) - blik) * 1.6 + zoek * (1 - praten)));
  uit[begin + 6] = -leest * 0.9;
}
