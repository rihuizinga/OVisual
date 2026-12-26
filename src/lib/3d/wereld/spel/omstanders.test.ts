import { expect, test } from 'vitest';
import type { Hindernis } from '../typen';
import { maakKasten } from './omstanders';

const blok = (x: number, hoog: number, van = 0): Hindernis =>
  ({ vlak: [[x, 0], [x + 1, 0], [x + 1, 1], [x, 1]], van, tot: van + hoog });

test('de camera mijdt hoge kasten om je heen, niet een bankje, iets ver weg of een andere verdieping', () => {
  const [dicht, laag]: Hindernis[][] = [[blok(1, 9)], []];
  const bak = blok(4, 1.2);
  const kast = blok(2, 2);
  const volg = maakKasten({ dicht: dicht!, laag: laag! }, () => [kast, bak, blok(3, 0.9), blok(30, 2), blok(2, 2, -9)]);
  volg(0.1, { x: 0, y: 0, z: 0 });
  expect(dicht).toEqual([kast]);
  // Ook op het dak van de kast kan hij van bovenaf neerkijken.
  expect(laag).toEqual([kast, bak]);
});
