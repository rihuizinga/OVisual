import { afterEach, expect, test, vi } from 'vitest';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { maakNavigatie } from '../../../navigatie';
import type { Plaats } from '../../../wereld/typen';
import { maakIndeling } from '../../indeling';
import type { Winkelsoort } from '../../indeling/typen';
import { OPSTAP_M } from '../../indeling/vloer';
import { maakDelft, MIDDAG, zetKlok, type Delft } from './delfthulp';

const ROLSTOEL = { rolstoel: true, metKaart: true } as const;
let delft: Delft | null = null;

afterEach(() => {
  delft?.opruimen();
  delft = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('met een rolstoel kom je in elke winkel bij alles wat je kunt gebruiken, en ook weer naar buiten', { timeout: 120_000 }, () => {
  zetKlok(MIDDAG);
  delft = maakDelft(4, 0);
  const { station, navigatie, winkels, zetNeer, wacht } = delft;
  const hal = station.plekken.find(({ soort }) => soort === 'kaartautomaat')!;
  const kan = (van: Plaats, naar: Plaats) => navigatie.route(van, naar, ROLSTOEL) !== null;
  const mis = new Set<string>();
  const gezien = new Set<string>();
  for (const { id, plekken } of winkels.winkels) {
    // Een winkel werkt pas echt als je in de buurt bent.
    zetNeer(plekken.buiten);
    wacht(1);
    for (const ding of winkels.bedienbaar().filter((een) => een.id.startsWith(id) && een.sta)) {
      const [plek, wat] = [ding.sta!(), ding.id.replace(/(-\d+)+$/, '')];
      gezien.add(id);
      if (!kan(hal, plek)) mis.add(`${wat}: heen`);
      if (!kan(plek, hal)) mis.add(`${wat}: terug`);
    }
  }
  expect(gezien.size).toBe(4);
  expect([...mis]).toEqual([]);
});

const MATEN: readonly [Winkelsoort, number, number][] = [
  ['supermarkt', 14.1, 6.6], ['supermarkt', 9.8, 6], ['kiosk', 6, 6], ['kiosk', 5, 5],
  ['koffie', 11.8, 6], ['koffie', 7, 5], ['bakker', 7, 5],
  ['grill', 6.84, 4.2], ['burger', 9, 6], ['sushi', 8, 5], ['pasta', 8, 5], ['winkel', 7, 5], ['warenhuis', 12, 7], ['drogist', 8, 6],
];

test.each(MATEN)('ook in een %s van %d bij %d meter past een rolstoel overal', (soort, breed, diep) => {
  const { vloeren, hindernissen, vakken, deuren, plekken } = maakIndeling({ soort, breed, diep, hoog: 3 }, vastToeval());
  const hal = { id: 'hal', soort: 'hal', vlak: [[-9, 0], [9, 0], [9, 6], [-9, 6]], hoogte: () => -OPSTAP_M } as const;
  const navigatie = maakNavigatie({ vloeren: [hal, ...vloeren], hindernissen });
  const buiten = { x: 0, y: -OPSTAP_M, z: 4 };
  const mis = [
    ...vakken.filter(({ achterBalie }) => !achterBalie).map(({ id, sta }) => [id, sta] as const),
    ...deuren.map(({ id, sta }) => [id, sta] as const), ...plekken.kassa.map((sta) => ['kassa', sta] as const),
    ...(plekken.ophalen ? [['ophalen', plekken.ophalen] as const] : []),
  ].filter(([, sta]) => !navigatie.route(buiten, sta, ROLSTOEL) || !navigatie.route(sta, buiten, ROLSTOEL));
  expect(mis.map(([id, { x, z }]) => `${id.replace(/-\d+-\d+$/, '')} op ${x.toFixed(1)}, ${z.toFixed(1)}`)
    .filter((een, i, alle) => alle.indexOf(een) === i)).toEqual([]);
});
