import { afterEach, expect, test, vi } from 'vitest';
import { product, type Schapsoort } from '@/lib/winkel/producten';
import type { Proefcode } from '../../../station/algemeen/proef/laad';
import type { Winkelsoort } from '../../indeling/typen';
import { maakAnder, MIDDAG, zetKlok, type Delft } from './delfthulp';

/** Zaken met een eigen lijst waren, op een station waar ze echt zijn. */
const ZAKEN: [naam: string, soort: Winkelsoort, code: Proefcode, schappen: Schapsoort[]][] = [
  ['Etos', 'drogist', 'UT', ['verzorging', 'gezond']],
];
let proef: Delft | undefined;
afterEach(() => {
  proef?.opruimen();
  proef = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test.each(ZAKEN)('bij %s pak je iets, betaal je en loop je weer naar buiten', { timeout: 120_000 }, (naam, soort, code, schappen) => {
  zetKlok(MIDDAG);
  proef = maakAnder(code, 4, (station) => {
    for (const winkel of station.winkels) if (winkel.naam === naam) winkel.soort = soort;
  });
  const { winkels, station, zetNeer, loop, doe, wacht, tas } = proef;
  const buiten = station.plekken.find((plek) => plek.naam === naam)!;
  const zaak = winkels.winkels.find(({ id }) => id === buiten.id)!;
  zetNeer(buiten);
  expect(loop(zaak.plekken.binnen)).toBeLessThan(1.3);
  const schap = winkels.bedienbaar().find((een) => een.handelingen().some(({ id }) => id === 'pak'))!;
  expect(doe(schap.id, 'pak')).toBeNull();
  wacht(1);
  const balie = winkels.bedienbaar().find((een) => een.naam === 'Toonbank')!;
  expect(doe(balie.id, 'afrekenen')).toBeNull();
  const betaal = () => balie.handelingen().find(({ id }) => id === 'pas' || id === 'nee' || id.startsWith('tas-nee'));
  for (let keer = 0; keer < 4 && wacht(5, () => betaal() !== undefined); keer++) {
    betaal()!.doe();
    wacht(1);
  }
  expect(tas.inhoud().dingen).toHaveLength(1);
  expect(schappen).toContain(product(tas.inhoud().dingen[0]!.product).schap);
  expect(loop(buiten)).toBeLessThan(1.3);
});
