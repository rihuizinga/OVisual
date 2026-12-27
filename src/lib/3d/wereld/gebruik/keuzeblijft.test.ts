import { expect, test } from 'vitest';
import type { Bedienbaar, Navigatie, Plaats } from '../typen';
import { maakGebruik, NIETS, type Gebruiksstand } from './maakGebruik';

const ding = (id: string, x: number): Bedienbaar => ({
  id, naam: id, bereik: 1, plek: () => ({ x, y: 1, z: 0 }), sta: () => ({ x, y: 0, z: 0.5, hoek: 0 }),
  handelingen: () => [{ id: `pak-${id}`, naam: 'Pakken', doe: () => {} }],
});

/** Een winkel met een schap vlakbij en een broodje zes meter verderop. */
function maakWinkel() {
  const dingen = [ding('thee', 0), ding('broodje', 6)];
  const ik = { x: 0, y: 0, z: 0.5, hoek: 0 };
  let [stand, onderweg, begin]: [Gebruiksstand, boolean, () => void] = [NIETS, false, () => {}];
  const navigatie = { stap: (van: Plaats, dx: number, dz: number) => ({ x: van.x + dx, y: van.y, z: van.z + dz }) } as Navigatie;
  const gebruik = maakGebruik({
    dingen: () => dingen, tas: () => [], navigatie,
    speler: { stand: () => ik, bezig: () => 'lopen', onderweg: () => onderweg, kijkNaar: () => {} },
    // De weg is er pas later, zoals in de app.
    loop: (plek, _, na) => void (begin = () => {
      onderweg = true;
      gebruik.ververs(0.3, 1);
      Object.assign(ik, plek);
      onderweg = false;
      na();
    }),
    bijGebruik: (nieuw) => void (stand = nieuw), bijBericht: () => {},
  });
  return { dingen, gebruik, gekozen: () => stand.ding?.id, komAan: () => begin() };
}

test('wat je verderop kiest blijft gekozen terwijl de weg nog wordt gezocht', () => {
  const { gebruik, gekozen, komAan } = maakWinkel();
  gebruik.kies('broodje');
  for (let i = 0; i < 10; i++) gebruik.ververs(0.3, 0);
  expect(gekozen()).toBe('broodje');
  komAan();
  gebruik.ververs(0.3, 0);
  expect(gekozen()).toBe('broodje');
});

test('loop je zelf weg, dan laat je de keuze los', () => {
  const { gebruik, gekozen } = maakWinkel();
  gebruik.kies('broodje');
  gebruik.ververs(0.3, 1.5);
  gebruik.ververs(0.3, 0);
  expect(gekozen()).toBe('thee');
});

test('is het ding weg nadat je iets koos, dan is de knop ook meteen weg', () => {
  const { dingen, gebruik, gekozen } = maakWinkel();
  gebruik.ververs(0.3, 0);
  expect(gekozen()).toBe('thee');
  gebruik.doe('pak-thee');
  dingen.shift();
  gebruik.ververs(0.3, 0);
  expect(gekozen()).toBeUndefined();
});
