import { afterEach, expect, test, vi } from 'vitest';
import { maakDelft, MIDDAG, zetKlok, type Delft } from './delfthulp';
import { AH, koopBroodje, winkel } from './koophulp';

let delft: Delft;
const RUIM = 60_000;

function open(tijd: string, zaad?: number, drukte?: number) {
  zetKlok(tijd);
  return (delft = maakDelft(zaad, drukte));
}
afterEach(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('vanaf straat, hal en elk perron loop je elke open winkel in en uit, ook als het druk is', { timeout: 4 * RUIM }, () => {
  const { station, winkels, buiten, loop, zetNeer } = open(MIDDAG, 4, 1);
  const hal = station.plekken.find(({ soort }) => soort === 'kaartautomaat')!;
  const perrons = station.perrons.map(({ id }) => station.plekken.find(({ soort, vloer }) => soort === 'wachtplek' && vloer === id)!);
  expect(winkels.winkels.map(({ naam }) => naam).sort()).toEqual(['AH to go', 'Kiosk', 'Smullers', 'Starbucks']);
  expect(perrons).toHaveLength(2);
  const mis: string[] = [];
  for (const [van, begin] of [['straat', buiten], ['hal', hal], ['perron 1', perrons[0]!], ['perron 2', perrons[1]!]] as const) {
    for (const { naam, plekken } of winkels.winkels) {
      zetNeer(begin);
      for (const [waar, plek] of [['binnen', plekken.binnen], ['kassa', plekken.kassa[0]], ['terug', begin]] as const) {
        // Lang niet elke winkel heeft een kassa, zoals de snackmuur.
        if (!plek) continue;
        if (waar === 'terug' && plekken.poort) winkels.bedienbaar().find(({ id }) => id.endsWith('-poort'))?.handelingen()[0]?.doe();
        const over = loop(plek);
        if (over === null || over > 1.3) mis.push(`${van} > ${naam} ${waar}: ${over?.toFixed(1) ?? 'geen weg'}`);
      }
    }
  }
  expect(mis).toEqual([]);
});

test.each([1, 4, 9])('in de AH to go koop je een broodje uit de koeling en eet je het op (toeval %i)', { timeout: RUIM }, (zaad) => {
  const { winkels, loop, doe, tas, buiten, wacht, afval } = open(MIDDAG, zaad);
  expect(loop(winkel(delft, 'AH to go').plekken.binnen)).toBeLessThan(1.3);
  expect(koopBroodje(delft)).toEqual([]);
  expect(tas.inhoud().dingen).toHaveLength(1);
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
  expect(tas.inhoud().afval).toEqual([]);
  expect(doe(`${AH}-poort`, 'scan')).toBeNull();
  expect(afval.inHand('ik')?.soort).toBe('bonnetje');
  expect(loop(buiten)).toBeLessThan(1.3);
  winkels.tashandelingen()[0]!.doe();
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
});

test('laat je je bonnetje hangen, dan zit je niet vast: terug kan, en langs de ingang naar buiten ook', { timeout: RUIM }, () => {
  const { winkels, loop, doe, pakBon, buiten, wacht, meldingen, tas } = open(MIDDAG, 4, 0);
  loop(winkel(delft, 'AH to go').plekken.binnen);
  expect(koopBroodje(delft, false)).toEqual([]);
  const { poort } = winkel(delft, 'AH to go').plekken;
  expect(loop(poort!)).toBeLessThan(1);
  wacht(1);
  expect(meldingen.at(-1)).toContain('Je bonnetje hangt nog uit de kassa');
  expect(pakBon()).toBeNull();
  expect(doe(`${AH}-poort`, 'scan')).toBeNull();
  // Tot de koeling vanzelf weer dicht is.
  wacht(30);
  loop(winkel(delft, 'AH to go').plekken.binnen);
  expect(koopBroodje(delft, false)).toEqual([]);
  expect(winkels.bedienbaar().some(({ naam, handelingen }) => naam === 'Bonnetje' && handelingen().length > 0)).toBe(true);
  expect(loop(buiten)).toBeLessThan(1.3);
  expect(tas.inhoud().dingen).toHaveLength(2);
});

test('vertrek je met de trein, dan gaan de winkels weg en houd je wat je in je hand hebt', { timeout: RUIM }, () => {
  const { winkels, loop, wacht, tas, navigatie, buiten } = open(MIDDAG);
  const heen = winkel(delft, 'AH to go').plekken.binnen;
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
  winkels.opruimen();
});

test('wat je binnen opeet gooi je daar weg, en het personeel ziet dat', { timeout: RUIM }, () => {
  const { winkels, loop, wacht, doe, tas, diensten } = open(MIDDAG);
  loop(winkel(delft, 'AH to go').plekken.binnen);
  expect(koopBroodje(delft)).toEqual([]);
  while (tas.inhoud().dingen.length > 0) winkels.tashandelingen()[0]!.doe();
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
  const bak = winkels.bedienbaar().find(({ naam }) => naam === 'Prullenbak')!;
  expect(doe(bak.id, 'weggooien')).toBeNull();
  expect(diensten.map(({ actie }) => actie)).toContain('afvalWeg');
});
