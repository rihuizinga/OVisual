import type { Gebaar } from './typen';

/** Seconden voor vertrek waarop iets begint. Eén tijdlijn voor beeld, deuren en geluid. */
const [STAP_UIT, KIJK, HAND_OP, FLUIT, FLUIT_KLAAR, STAP_IN, DEUREN_DICHT, EIGEN_DEUR_DICHT] = [32, 28, 17, 15, 13, 12, 10, 5];

export type Conducteurplek = 'binnen' | 'perron' | 'deuropening';

export interface Vertrekstand {
  conducteur: { plek: Conducteurplek; gebaar: Gebaar };
  /** Alle deuren behalve die van de conducteur. */
  deuren: 'open' | 'dicht';
  /** De conducteur kijkt nog één keer langs de trein en sluit deze deur als laatste. */
  eigenDeur: 'open' | 'dicht';
  /** Reizigers mogen nog instappen; na het fluitje niet meer. */
  instappen: boolean;
  rijdt: boolean;
}

function conducteurBij(nog: number): Vertrekstand['conducteur'] {
  if (nog > STAP_UIT || nog <= EIGEN_DEUR_DICHT) return { plek: 'binnen', gebaar: 'staan' };
  if (nog <= STAP_IN) return { plek: 'deuropening', gebaar: 'kijken' };
  if (nog <= FLUIT && nog > FLUIT_KLAAR) return { plek: 'perron', gebaar: 'fluiten' };
  if (nog <= HAND_OP && nog > FLUIT) return { plek: 'perron', gebaar: 'zwaaien' };
  return { plek: 'perron', gebaar: nog > KIJK ? 'staan' : 'kijken' };
}

/** Hoe een trein met conducteur vertrekt; `nog` is het aantal seconden tot hij gaat rijden. */
export function vertrekstand(nog: number): Vertrekstand {
  return {
    conducteur: conducteurBij(nog),
    deuren: nog > DEUREN_DICHT ? 'open' : 'dicht',
    eigenDeur: nog > EIGEN_DEUR_DICHT ? 'open' : 'dicht',
    instappen: nog > FLUIT,
    rijdt: nog <= 0,
  };
}

/** Klonk het fluitje tussen het vorige en dit beeld? Zo hoor je het precies één keer, ook als een beeld lang duurt. */
export const fluitNu = (nogVorige: number, nog: number) => nogVorige > FLUIT && nog <= FLUIT && nog > FLUIT_KLAAR;
