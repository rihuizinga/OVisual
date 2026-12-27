import type { Rij, Warengroep } from './rij';

/** Appels, sinaasappels en bananen liggen al bij het fruit van de winkels. */
const MARKT: Rij[] = [
  ['aardbeien', 'aardbeien', 300, 'Van de kraam', 'bak', [0.15, 0.072, 0.12], '#d8203c', '#f6f1e2', 'wikkel'],
  ['peer', 'peer', 95, 'Van de kraam', 'bol', [0.075, 0.095, 0.075], '#a3a549', '#6b5a2a', null],
  ['jonge-kaas', 'stuk jonge kaas', 500, 'Van de kraam', 'doos', [0.13, 0.09, 0.045], '#f6d873', '#e8b63a', null],
  ['oude-kaas', 'stuk oude kaas', 700, 'Van de kraam', 'doos', [0.13, 0.09, 0.045], '#e2a43c', '#8a4a22', null],
  ['kaasblokjes', 'blokjes kaas', 250, 'Van de kraam', 'bak', [0.12, 0.06, 0.12], '#f3cc5c', '#f6f1e2', 'wikkel'],
  ['stroopwafel', 'verse stroopwafel', 250, 'Van de kraam', 'doos', [0.115, 0.125, 0.014], '#f5efe0', '#c17f35', 'zakje'],
  ['krentenbol', 'krentenbol', 100, 'Van de kraam', 'bol', [0.1, 0.065, 0.1], '#b9732e', '#3a2018', 'zakje'],
  ['heel-brood', 'heel brood', 350, 'Van de kraam', 'broodje', [0.26, 0.11, 0.12], '#b9783a', '#f0d6a4', null],
];

export const MARKTWAREN: readonly Warengroep[] = [['markt', 'eten', 4, MARKT]];
