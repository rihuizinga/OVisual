import { expect, test } from 'vitest';
import { winkelmerk } from './winkels';

test('kent de winkels van Delft en laat onbekende namen gewoon', () => {
  for (const naam of ['AH to go', 'Kiosk', 'Starbucks', 'Smullers', 'The Döner Company', 'GWK Travelex'])
    expect(winkelmerk(naam)).not.toBeNull();
  expect(winkelmerk('Lebkov')).toBeNull();
});
