import type { Punt } from '../../spoor/spoorpad';
import type { Autosoort } from '../typen';

/**
 * Maten van een auto in meters. De neus ligt op 0, de achterkant op `lang`, en `y` telt vanaf de weg.
 * Het zijn eigen vormen in gewone maten, geen bestaand merk of type.
 */
export interface Automaat {
  lang: number;
  breed: number;
  hoog: number;
  wielbasis: number;
  /** Afstand van de neus tot de vooras. */
  vooras: number;
  wiel: number;
  /** Bovenrand van de bak van neus tot achterkant, als (z, y): motorkap, onderkant van de ruiten en achterklep. */
  lijn: readonly Punt[];
  /** Waar de voorruit begint, het dak begint, het dak eindigt en de achterruit ophoudt. */
  kap: readonly [begin: number, dak: number, dakEind: number, eind: number];
  /** Verticale stijlen tussen de zijruiten. */
  stijlen: readonly number[];
  /** De zijruiten houden hier op; daarachter is het dicht. */
  ruitTot: number;
  /** Bij een bestelbus zit er achterin geen glas. */
  dicht?: true;
}

export const MATEN: Record<Autosoort, Automaat> = {
  stadsauto: {
    lang: 3.6, breed: 1.65, hoog: 1.49, wielbasis: 2.4, vooras: 0.66, wiel: 0.29,
    lijn: [[0, 0.72], [0.12, 0.83], [0.45, 0.92], [0.92, 0.98], [3.2, 1.0], [3.52, 0.96], [3.6, 0.86]],
    kap: [0.82, 1.5, 3.12, 3.5], stijlen: [2.25], ruitTot: 3.05,
  },
  hatchback: {
    lang: 4.25, breed: 1.79, hoog: 1.46, wielbasis: 2.62, vooras: 0.84, wiel: 0.315,
    lijn: [[0, 0.69], [0.14, 0.8], [0.55, 0.89], [1.22, 0.96], [3.7, 0.99], [4.14, 0.97], [4.25, 0.84]],
    kap: [1.08, 1.92, 3.55, 4.12], stijlen: [2.58, 3.32], ruitTot: 3.62,
  },
  stationwagen: {
    lang: 4.7, breed: 1.82, hoog: 1.47, wielbasis: 2.75, vooras: 0.88, wiel: 0.325,
    lijn: [[0, 0.69], [0.15, 0.8], [0.6, 0.89], [1.32, 0.96], [4.2, 0.99], [4.6, 0.97], [4.7, 0.84]],
    kap: [1.16, 2.05, 4.22, 4.6], stijlen: [2.72, 3.55], ruitTot: 4.2,
  },
  elektrisch: {
    lang: 4.35, breed: 1.83, hoog: 1.57, wielbasis: 2.72, vooras: 0.8, wiel: 0.345,
    lijn: [[0, 0.78], [0.13, 0.9], [0.45, 0.98], [1.02, 1.03], [3.7, 1.07], [4.22, 1.06], [4.35, 0.92]],
    kap: [0.88, 1.75, 3.55, 4.2], stijlen: [2.55, 3.35], ruitTot: 3.72,
  },
  bestelbus: {
    lang: 5, breed: 1.93, hoog: 1.95, wielbasis: 3.1, vooras: 0.92, wiel: 0.33,
    lijn: [[0, 0.82], [0.12, 0.95], [0.4, 1.05], [0.8, 1.1], [4.86, 1.1], [4.95, 1.08], [5, 1.0]],
    kap: [0.7, 1.45, 4.86, 4.95], stijlen: [], ruitTot: 2.3, dicht: true,
  },
};

/** Onderkant van de bak, en hoeveel ruimer de wielkast is dan het wiel. */
export const [ONDER_Y, KAST_M] = [0.2, 0.055];
/** Ligt een punt tussen twee knikken, dan volgt het de rechte lijn. */
export function opLijn(lijn: readonly Punt[], z: number): number {
  const i = Math.max(1, lijn.findIndex(([ver]) => ver >= z));
  const [[az, ay], [bz, by]] = [lijn[i - 1]!, lijn[i]!];
  return ay + (by - ay) * Math.min(1, Math.max(0, (z - az) / (bz - az)));
}
