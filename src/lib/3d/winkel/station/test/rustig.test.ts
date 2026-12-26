import { afterEach, expect, test, vi } from 'vitest';
import { maakDelft, MIDDAG, zetKlok, type Delft } from './delfthulp';

let delft: Delft;
afterEach(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Laat beelden voorbijgaan zoals in de app: tussen twee beelden komen antwoorden binnen. */
async function beelden(aantal: number, tot = () => false) {
  for (let i = 0; i < aantal && !tot(); i++) {
    delft.wacht(0.1);
    await Promise.resolve();
  }
  return tot();
}

test('winkels ontstaan terwijl je loopt, en klanten zoeken hun weg zonder het beeld op te houden', { timeout: 60_000 }, async () => {
  zetKlok(MIDDAG);
  delft = maakDelft(4, 1, true);
  const { winkels, station, navigatie, zetNeer } = delft;
  const nu = vi.spyOn(performance, 'now');
  let klok = 0;
  // Elk stukje werk duurt hier drie milliseconden: dan past er precies één in een beeld.
  nu.mockImplementation(() => (klok += 3));
  zetNeer(station.plekken.find(({ id }) => id === 'winkel-AH to go')!);
  expect(winkels.winkels.every(({ plekken }) => plekken() === null)).toBe(true);
  delft.wacht(0.1);
  expect(winkels.vloeren()).toEqual([]);
  nu.mockRestore();
  const klaar = () => winkels.winkels.every(({ plekken }) => plekken() !== null);
  expect(await beelden(400, klaar)).toBe(true);
  const ah = winkels.winkels.find(({ naam }) => naam === 'AH to go')!;
  expect(navigatie.route(delft.buiten, ah.plekken()!.binnen)).not.toBeNull();

  const waar = new Map(winkels.mensen().map(({ id, houding: { x, z } }) => [id, { x, z }]));
  expect(waar.size).toBeGreaterThan(5);
  await beelden(300);
  const verplaatst = winkels.mensen().filter(({ id, houding: { x, z } }) => {
    const was = waar.get(id);
    return was && Math.hypot(was.x - x, was.z - z) > 1;
  });
  expect(verplaatst.length).toBeGreaterThan(2);
});

test('opruimen midden in het bouwen laat niets achter', () => {
  zetKlok(MIDDAG);
  delft = maakDelft(4, 1, true);
  vi.spyOn(performance, 'now').mockImplementation(((t) => () => (t += 3))(0));
  delft.zetNeer(delft.station.plekken.find(({ id }) => id === 'winkel-AH to go')!);
  delft.wacht(3);
  const { groep } = delft.winkels;
  expect(() => delft.winkels.opruimen()).not.toThrow();
  expect(groep.parent).toBeNull();
  delft = { ...delft, opruimen: delft.station.opruimen };
});
