import { expect, test } from 'vitest';
import { dt } from './dt';
import { STATIONSBUURT } from './stationsbuurt';

test('de huizen rond het Stationsplein hebben een kleur die als schatting te herkennen is', () => {
  const huizen = Object.entries(STATIONSBUURT);
  expect(huizen).toHaveLength(17);
  for (const [nummer, huis] of huizen) {
    expect(nummer).toMatch(/^0503\d{12}$/);
    expect(huis).toMatchObject({ herkomst: 'geschat', muur: expect.stringMatching(/^#[0-9a-f]{6}$/) as string });
    // Geen open bron bevestigt hier een naam, dus die noemen we niet.
    expect(huis.naam).toBeUndefined();
    expect(dt.panden[nummer]).toBe(huis);
  }
});
