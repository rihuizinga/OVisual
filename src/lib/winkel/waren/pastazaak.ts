import type { Rij, Warengroep } from './rij';

const BEKER = [0.12, 0.085, 0.12] as const;

const PASTA: Rij[] = [
  ['pasta-tomaat', 'pasta tomatensaus', 795, 'Aldente', 'bak', BEKER, '#d8432f', '#7d1f26', 'wikkel'],
  ['pasta-pesto', 'pasta pesto', 875, 'Aldente', 'bak', BEKER, '#6f9e3c', '#7d1f26', 'wikkel'],
  ['pasta-bolognese', 'pasta bolognese', 895, 'Aldente', 'bak', BEKER, '#9c3d22', '#7d1f26', 'wikkel'],
  ['pasta-carbonara', 'pasta carbonara', 895, 'Aldente', 'bak', BEKER, '#f0dca4', '#7d1f26', 'wikkel'],
  ['focaccia', 'focaccia mozzarella', 595, 'Aldente', 'broodje', [0.16, 0.06, 0.1], '#f4ecd2', '#7d1f26', 'zakje'],
  ['tiramisu', 'tiramisu', 395, 'Aldente', 'bak', [0.09, 0.06, 0.09], '#6b4a2e', '#7d1f26', 'wikkel'],
];

export const PASTAZAAK: readonly Warengroep[] = [['pasta', 'eten', 5, PASTA]];
