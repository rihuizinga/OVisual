import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../spoor/spoorpad';

interface Plek { langs: number; opzij: number }

/** Plekken op één perron, zo ver naar voren en van de rand. `abri: null` is geen abri; `naastDeur` is waar je wacht. */
export interface Eigenplek {
  paal?: Plek;
  scherm?: Plek;
  abri?: Plek | null;
  naastDeur?: number;
}

export interface Perronkaart {
  letter: string;
  /** Zo ver ligt dit perron naar voren; het busstation loopt als een trap. */
  langs: number;
  /** De stoeprand waar de bus langs stopt. */
  rand: number;
  /** Omtrek als `langs` en `opzij`. */
  vlak: readonly Punt[];
  /** Staan paal, scherm of abri hier anders dan op de andere perrons, bijvoorbeeld om een boom heen? */
  eigen?: Eigenplek;
  /** Lijnen op een gewone werkdag, met de vervoerder. Leeg als er volgens de dienstregeling niets vertrekt. */
  lijnen: readonly string[];
}

export interface Busstationskaart {
  naam: string;
  midden: Coordinaat;
  vooruit: Punt;
  perrons: readonly Perronkaart[];
  /** Een tramhalte: geen oversteken voor de neus langs, en zo ver zit de voorste deur van de voorkant. */
  tram?: { naarDeur: number; links?: boolean };
}

/**
 * Busstation Delft. Vorm en plek van de perrons, haltepalen en abri's komen uit de Basisregistratie Grootschalige Topografie van
 * 26 december 2026, de letters en lijnen uit de landelijke dienstregeling van die week. Hoe een abri en een paal eruitzien weten we
 * niet; dat is een eigen ontwerp.
 */
export const BUSSTATION_DELFT: Busstationskaart = {
  naam: 'Delft, Station Delft',
  midden: { lat: 52.0066680908203, lng: 4.35638904571533 },
  vooruit: [-0.425, -0.905],
  perrons: [
    {
      letter: 'D', langs: 0, rand: 33.86, lijnen: [],
      vlak: [
        [4.97, 34.42], [2.96, 33.83], [-14.56, 33.97], [-25.55, 34.88], [-26, 35.14], [-26.17, 35.64], [-25.94, 36.15], [-25.43, 36.37],
        [4.54, 36.39], [5.16, 36.15], [5.52, 35.57], [5.43, 34.9],
      ],
    },
    {
      letter: 'E', langs: 1.18, rand: 39.37, lijnen: ['40', '172'],
      vlak: [
        [6.08, 39.89], [3.94, 39.36], [-13.47, 39.43], [-18.9, 39.78], [-24.31, 40.38], [-24.77, 40.64], [-24.95, 41.15], [-24.71, 41.66],
        [-24.21, 41.87], [5.41, 41.85], [6.2, 41.72], [6.67, 41.16], [6.63, 40.4],
      ],
    },
    {
      letter: 'F', langs: 2.38, rand: 44.85, lijnen: ['455', '69'],
      vlak: [
        [7.08, 45.27], [5.3, 44.82], [-13.21, 44.94], [-18.13, 45.28], [-23.08, 45.87], [-23.55, 46.13], [-23.7, 46.65], [-23.47, 47.14],
        [-22.97, 47.34], [5.95, 47.35], [7.15, 47.27], [7.72, 46.78], [7.76, 45.89],
      ],
    },
    {
      letter: 'G', langs: 3.59, rand: 50.37, lijnen: ['33', '37', '455'],
      vlak: [
        [8.41, 50.81], [6.62, 50.34], [-11.89, 50.46], [-21.79, 51.33], [-22.26, 51.59], [-22.44, 52.11], [-22.21, 52.61], [-21.72, 52.83],
        [8.18, 52.81], [8.83, 52.55], [9.15, 51.93], [8.98, 51.25],
      ],
    },
    {
      letter: 'H', langs: 4.75, rand: 55.75, lijnen: ['53', '61', '64'],
      vlak: [
        [9.77, 56.1], [8.16, 55.7], [-11, 55.97], [-20.56, 56.78], [-21.05, 57.05], [-21.23, 57.61], [-21.01, 58.12], [-20.51, 58.35],
        [9.31, 58.37], [10.01, 58.07], [10.39, 57.42], [10.3, 56.64],
      ],
    },
    {
      letter: 'I', langs: 5.96, rand: 61.34, lijnen: ['60', '62', '63'],
      vlak: [
        [10.98, 61.88], [9.87, 61.47], [8.7, 61.32], [-8.04, 61.39], [-13.7, 61.74], [-19.34, 62.36], [-19.8, 62.62], [-19.97, 63.11],
        [-19.75, 63.62], [-19.25, 63.84], [9.99, 63.82], [10.89, 63.71], [11.41, 63.23], [11.47, 62.45],
      ],
    },
  ],
};

/** Stations met een busstation dat we kennen. */
export const BUSSTATIONS: Readonly<Record<string, Busstationskaart>> = { DT: BUSSTATION_DELFT };
