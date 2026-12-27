import type { Rij, Warengroep } from './rij';

const KAART = [0.08, 0.18, 0.025] as const;

const HUIS: Rij[] = [
  ['notitieboek', 'notitieboek', 350, 'Gewoon Goed', 'doos', [0.13, 0.18, 0.015], '#fbf6ea', '#2f6f73', null],
  ['pennen', 'gekleurde pennen', 299, 'Gewoon Goed', 'doos', KAART, '#fbf6ea', '#e9b63a', null],
  ['potloden', 'kleurpotloden', 325, 'Gewoon Goed', 'doos', [0.12, 0.18, 0.02], '#fbf6ea', '#d8434e', null],
  ['geurkaars', 'geurkaars', 450, 'Gewoon Goed', 'beker', [0.08, 0.09, 0.08], '#f7ead6', '#c98f86', null],
  ['sokken', 'sokken', 450, 'Gewoon Goed', 'doos', KAART, '#fbf6ea', '#3c5a99', null],
  ['handdoek', 'handdoek', 600, 'Gewoon Goed', 'doos', [0.22, 0.08, 0.15], '#a9c7bd', '#5f8f82', null],
  ['lunchtrommel', 'lunchtrommel', 650, 'Gewoon Goed', 'doos', [0.18, 0.07, 0.12], '#f2c9b0', '#d9764a', null],
  ['drinkfles', 'drinkfles', 1000, 'Gewoon Goed', 'fles', [0.07, 0.19, 0.07], '#8fb3c9', '#f3efe6', null],
];

/** Van de toonbank. */
const WORST: Rij[] = [
  ['broodje-rookworst', 'broodje rookworst', 395, 'Gewoon Goed', 'broodje', [0.19, 0.07, 0.08], '#d29a55', '#9c3f26', 'zakje'],
  ['rookworst', 'warme rookworst', 350, 'Gewoon Goed', 'broodje', [0.2, 0.042, 0.042], '#a8492b', '#7a2f1a', 'zakje'],
  ['tompouce', 'tompouce', 225, 'Gewoon Goed', 'doos', [0.11, 0.05, 0.05], '#f8e7b0', '#ef9fb8', 'zakje'],
];

export const WARENHUIS: readonly Warengroep[] = [['huis', 'bewaren', 1, HUIS], ['worst', 'eten', 4, WORST]];
