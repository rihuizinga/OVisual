import type { Rij, Warengroep } from './rij';

const DOOS = [0.2, 0.05, 0.13] as const;
const KOM = [0.16, 0.075, 0.16] as const;
const BAKJE = [0.13, 0.055, 0.13] as const;

/** Uit de koeling, om zelf te pakken. */
const SUSHI: Rij[] = [
  ['sushi-zalm', 'nigiri zalm', 895, 'Stokjes', 'doos', DOOS, '#f28a5b', '#1f2326', 'wikkel'],
  ['sushi-maki', 'maki komkommer', 595, 'Stokjes', 'doos', DOOS, '#7dbb55', '#1f2326', 'wikkel'],
  ['sushi-california', 'california rol', 795, 'Stokjes', 'doos', DOOS, '#ef6a4a', '#1f2326', 'wikkel'],
  ['sushi-avocado', 'rol met avocado', 695, 'Stokjes', 'doos', DOOS, '#a9c94f', '#1f2326', 'wikkel'],
  ['sushi-mix', 'sushi gemengd', 1195, 'Stokjes', 'doos', [0.24, 0.05, 0.16], '#f6b04a', '#1f2326', 'wikkel'],
];

/** Warm van de kaart. */
const KEUKEN: Rij[] = [
  ['ramen', 'ramen met ei', 1195, 'Stokjes', 'bak', KOM, '#eccb7c', '#ee7623', 'wikkel'],
  ['rijst-kip', 'rijst met krokante kip', 1095, 'Stokjes', 'bak', KOM, '#d9963f', '#ee7623', 'wikkel'],
  ['rijst-zalm', 'rijstkom met zalm', 1195, 'Stokjes', 'bak', KOM, '#f28a5b', '#ee7623', 'wikkel'],
  ['gyoza', 'gyoza met groente', 595, 'Stokjes', 'bak', BAKJE, '#efdcb2', '#ee7623', 'wikkel'],
  ['edamame', 'sojabonen', 425, 'Stokjes', 'bak', BAKJE, '#7dbb55', '#ee7623', 'wikkel'],
];
const SOEP: Rij[] = [['misosoep', 'misosoep', 350, 'Stokjes', 'beker', [0.085, 0.1, 0.085], '#c79a5b', '#ee7623', 'beker']];

export const SUSHIZAAK: readonly Warengroep[] = [
  ['sushi', 'eten', 4, SUSHI], ['japans', 'eten', 5, KEUKEN], ['japans', 'drinken', 4, SOEP],
];
