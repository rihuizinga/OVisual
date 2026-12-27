import { expect, test } from 'vitest';
import type { Bedienbaar, Navigatie, Stand } from '../typen';
import { maakGebruik, NIETS, type Gebruiksstand } from './maakGebruik';

test('de knop van een open deur staat er, ook achter je en naast een stoel, en gaat weg zodra je instapt', () => {
  const ik: Stand = { x: 0, y: 0, z: 0, hoek: 0 };
  let [stand, onderweg]: [Gebruiksstand, boolean] = [NIETS, false];
  const ding = (id: string, z: number, meer: Partial<Bedienbaar>): Bedienbaar => ({
    id, naam: id, bereik: 3, plek: () => ({ x: 0, y: 1, z }), ...meer,
    handelingen: () => [{ id, naam: id, doe: () => void (onderweg = true) }],
  });
  const gebruik = maakGebruik({
    dingen: () => [ding('stoel', -0.3, {}), ding('deur', 2, { altijd: true })], tas: () => [],
    speler: { stand: () => ik, bezig: () => 'lopen', onderweg: () => onderweg, kijkNaar: () => {} },
    navigatie: {} as Navigatie, loop: () => {}, bijGebruik: (nieuw) => void (stand = nieuw), bijBericht: () => {},
  });
  gebruik.ververs(1, 0);
  expect(stand.ding).toMatchObject({ id: 'deur', altijd: true });
  gebruik.doe('deur');
  gebruik.ververs(1, 1.4);
  expect(stand.ding).toBeNull();
});
