import { afterEach, expect, test } from 'vitest';
import { ervoor, zetErvoor } from './ervoor';

const [oog, ik] = [{ x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: -3 }];
afterEach(() => zetErvoor(null, ik));

test('wie tussen de camera en jou staat wordt doorzichtig, wie ernaast, erachter of erboven staat niet', () => {
  zetErvoor(oog, ik);
  expect(ervoor(0.1, 0, -1.5)).toBeLessThan(0.3);
  expect(ervoor(1.2, 0, -1.5)).toBe(1);
  expect(ervoor(0, 0, -4)).toBe(1);
  expect(ervoor(0, 2, -1.5)).toBe(1);
});

test('jijzelf blijft altijd te zien, en zonder camera achter je iedereen', () => {
  zetErvoor(oog, ik);
  expect(ervoor(ik.x, ik.y, ik.z)).toBe(1);
  zetErvoor(null, ik);
  expect(ervoor(0, 0, -1.5)).toBe(1);
});

test('wie vlak voor de camera zit vult het beeld niet, ook niet naast de lijn', () => {
  zetErvoor(oog, ik);
  expect(ervoor(0.7, 0, -0.6)).toBeLessThan(0.3);
  expect(ervoor(1.2, 0, -1.8)).toBe(1);
});
