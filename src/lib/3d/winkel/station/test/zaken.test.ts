import { afterEach, expect, test, vi } from 'vitest';
import { product, type Schapsoort } from '@/lib/winkel/producten';
import type { Proefcode } from '../../../station/algemeen/proef/laad';
import type { Winkelsoort } from '../../indeling/typen';
import { maakAnder, MIDDAG, zetKlok, type Delft } from './delfthulp';

/** Zaken met een eigen lijst waren, op een station waar ze echt zijn. */
const ZAKEN: [naam: string, soort: Winkelsoort, code: Proefcode, schappen: Schapsoort[]][] = [
  ['Etos', 'drogist', 'UT', ['verzorging', 'gezond']],
  ['HEMA', 'warenhuis', 'UT', ['huis', 'lezen', 'snack', 'drinken']],
];
let proef: Delft | undefined;
afterEach(() => {
  proef?.opruimen();
  proef = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Zaken waar je bij de toonbank bestelt en je eten wordt gemaakt. */
const EETHUIZEN: [naam: string, soort: Winkelsoort, code: Proefcode, product: string][] = [
  ['Burger King', 'burger', 'UT', 'burger-kaas'],
  ['HEMA', 'warenhuis', 'UT', 'broodje-rookworst'],
  ["Julia's", 'pasta', 'UT', 'pasta-pesto'],
  // YO! Sushi zit niet in Utrecht; een even groot pand daar doet voor.
  ['Dudok Patisserie', 'sushi', 'UT', 'ramen'],
];

function open(naam: string, soort: Winkelsoort, code: Proefcode) {
  zetKlok(MIDDAG);
  proef = maakAnder(code, 4, undefined, { [naam]: soort });
  const buiten = proef.station.plekken.find((plek) => plek.naam === naam)!;
  const zaak = proef.winkels.winkels.find(({ id }) => id === buiten.id)!;
  proef.zetNeer(buiten);
  expect(proef.loop(zaak.plekken.binnen)).toBeLessThan(1.3);
  return { ...proef, buiten, zaak };
}

/** Rekent af bij het personeel: geen tas, wel met de pas. */
function betaal({ winkels, doe, wacht }: Delft) {
  const balie = winkels.bedienbaar().find((een) => een.naam === 'Toonbank')!;
  expect(doe(balie.id, 'afrekenen')).toBeNull();
  const stap = () => balie.handelingen().find(({ id }) => id === 'pas' || id === 'nee' || id.startsWith('tas-nee'));
  for (let keer = 0; keer < 4 && wacht(5, () => stap() !== undefined); keer++) {
    stap()!.doe();
    wacht(1);
  }
}

test.each(ZAKEN)('bij %s pak je iets, betaal je en loop je weer naar buiten', { timeout: 120_000 }, (naam, soort, code, schappen) => {
  const { winkels, loop, doe, wacht, tas, buiten } = open(naam, soort, code);
  const schap = winkels.bedienbaar().find((een) => een.handelingen().some(({ id }) => id === 'pak'))!;
  expect(doe(schap.id, 'pak')).toBeNull();
  wacht(1);
  betaal(proef!);
  expect(tas.inhoud().dingen).toHaveLength(1);
  expect(schappen).toContain(product(tas.inhoud().dingen[0]!.product).schap);
  expect(loop(buiten)).toBeLessThan(1.3);
});

test.each(EETHUIZEN)('bij %s bestel je, betaal je en haal je je eten op', { timeout: 120_000 }, (naam, soort, code, gerecht) => {
  const { winkels, zaak, loop, doe, wacht, tas, buiten } = open(naam, soort, code);
  expect(loop(zaak.plekken.kassa[0]!)).toBeLessThan(1.3);
  const balie = winkels.bedienbaar().find((een) => een.naam === 'Toonbank')!;
  expect(doe(balie.id, `bestel-${gerecht}`)).toBeNull();
  betaal(proef!);
  const klaar = () => winkels.bedienbaar().find(({ id }) => id === `${zaak.id}-ophalen`);
  expect(wacht(40, () => klaar()?.handelingen().some(({ id }) => id === 'pak') ?? false)).toBe(true);
  expect(doe(klaar()!.id, 'pak')).toBeNull();
  wacht(1);
  expect(tas.inhoud().dingen.map((ding) => ding.product)).toEqual([gerecht]);
  expect(loop(buiten)).toBeLessThan(1.3);
});
