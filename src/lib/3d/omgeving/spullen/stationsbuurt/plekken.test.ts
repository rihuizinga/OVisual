import { expect, test } from 'vitest';
import { maakProjectie } from '../../../spoor/wereld';
import type { Ding } from '../plaats';
import { maakZitplekken } from '../zitplekken';
import { kiesBuurt } from './plekken';

const DELFT = { lat: 52.00667, lng: 4.35639 };
const buurt = kiesBuurt(DELFT);
const naar = maakProjectie(DELFT);
const lantaarn = ([x, z]: readonly [number, number]): Ding => ({ soort: 'lantaarn', x, y: 0, z, hoek: 1, hard: true });

test('de lantaarns op de westelijke kade worden gebogen en wit, die aan de overkant blijven gewoon', () => {
  const kade = [[52.007864, 4.356792], [52.00812, 4.356571], [52.008361, 4.35632], [52.007478, 4.357125]] as const;
  for (const punt of kade) expect(buurt.kies(lantaarn(naar(punt))).soort).toBe('kadelantaarn');
  expect(buurt.kies(lantaarn(naar([52.007961, 4.356961]))).soort).toBe('lantaarn');
});

test('op het plein staat een lichtmast, en geen houten bank waar een betonnen staat', () => {
  const plek = naar([52.00702, 4.355889]);
  expect(buurt.kies(lantaarn(plek)).soort).toBe('lichtmast');
  expect(buurt.vervangt(plek, 'bank')).toBe(true);
  expect(buurt.vervangt(plek, 'boom')).toBe(false);
});

test('tussen de ronde bakken kun je door', () => {
  const bakken = buurt.dingen.filter(({ soort }) => soort === 'bolbak');
  expect(bakken).toHaveLength(17);
  bakken.forEach((a, i) => bakken.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.45)));
});

test('op elke betonnen bank kun je zitten, met je gezicht naar het plein', () => {
  const plekken = maakZitplekken(buurt.dingen);
  expect(plekken).toHaveLength(12);
  const plein = (x: number, z: number) => buurt.opPlein([x, z]);
  for (const { x, z, hoek } of plekken) expect(plein(x + Math.sin(hoek), z - Math.cos(hoek))).toBe(true);
});
