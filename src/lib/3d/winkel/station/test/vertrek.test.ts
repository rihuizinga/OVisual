import { afterEach, expect, test, vi } from 'vitest';
import { koopBroodje, maakDelft, MIDDAG, zetKlok } from './delfthulp';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('vertrek je met de trein, dan gaan de winkels weg en houd je wat je in je hand hebt', { timeout: 60_000 }, () => {
  zetKlok(MIDDAG);
  const delft = maakDelft();
  const { winkels, loop, wacht, tas, navigatie, buiten } = delft;
  const heen = winkels.winkels.find(({ naam }) => naam === 'AH to go')!.plekken.binnen;
  loop(heen);
  expect(koopBroodje(delft, false)).toEqual([]);
  winkels.tashandelingen()[0]!.doe();
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
  winkels.ontruim();
  const { mensen, hindernissen, zitplekken, bedienbaar, vloeren, inHand } = winkels;
  expect([mensen, hindernissen, zitplekken, bedienbaar, vloeren].flatMap((lijst): unknown[] => [...lijst()])).toEqual([]);
  expect(navigatie.route(buiten, heen, { metKaart: true })).toBeNull();
  expect(winkels.beweegt()).toBe(false);
  expect(inHand()).not.toBeNull();
  while (winkels.tashandelingen().length > 0) winkels.tashandelingen()[0]!.doe();
  expect(tas.inhoud().dingen).toEqual([]);
  delft.opruimen();
});
