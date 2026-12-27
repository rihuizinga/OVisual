import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Stand } from '../typen';

/**
 * Stations waar de huurfietsen buiten staan. Alleen waar NS een OV-fietspunt meldt en er echte straten liggen. De plek komt van NS;
 * de precieze stand op de stoep is geschat, zodat je er goed bij kunt.
 */
const BUITEN: Readonly<Record<string, Omit<Stand, 'y'>>> = {
  GV: { x: -124.1, z: 18.9, hoek: -Math.PI / 4 },
};

export function huurplekBuiten(code: string, grond: Straathoogte): Stand | null {
  const plek = BUITEN[code];
  return plek ? { ...plek, y: grond(plek.x, plek.z) } : null;
}
