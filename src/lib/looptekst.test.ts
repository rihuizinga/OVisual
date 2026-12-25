import { expect, test } from 'vitest';
import { looptekst } from './looptekst';

test.each([
  [{ soort: 'lopen', richting: null, meters: 73 }, '75 meter lopen'],
  [{ soort: 'trap', richting: 'omhoog', meters: 10 }, 'Trap omhoog'],
  [{ soort: 'lift', richting: 'omlaag', meters: 0 }, 'Lift of helling omlaag'],
  [{ soort: 'trap', richting: null, meters: 3 }, 'Trap nemen'],
] as const)('beschrijft een stap', (stap, tekst) => expect(looptekst({ ...stap, punten: [] })).toBe(tekst));
