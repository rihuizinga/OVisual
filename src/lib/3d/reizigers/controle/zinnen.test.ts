import { expect, test } from 'vitest';
import { vraag } from './zinnen';

test.each([
  ['2026-12-27T06:10', 'Goedemorgen'], ['2026-12-27T11:59', 'Goedemorgen'], ['2026-12-27T12:00', 'Goedemiddag'],
  ['2026-12-27T17:59', 'Goedemiddag'], ['2026-12-27T18:00', 'Goedenavond'], ['2026-12-27T01:30', 'Goedenavond'],
])('om %s zegt de conducteur %s', (tijd, groet) => {
  expect(vraag(Date.parse(`${tijd}:00+01:00`))).toBe(`${groet}, mag ik je vervoerbewijs zien?`);
});
