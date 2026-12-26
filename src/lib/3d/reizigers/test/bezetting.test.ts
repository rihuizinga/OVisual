import { expect, it } from 'vitest';
import { MEESTE, naderend, schatReizigers } from '../bezetting';

const op = (moment: string) => Date.parse(moment);
const SPITS = op('2026-12-28T08:00:00+01:00');

it('is druk in de spits, rustig in de nacht en anders in het weekend', () => {
  const [spits, nacht] = [schatReizigers(SPITS, []), schatReizigers(op('2026-12-28T03:00:00+01:00'), [])];
  const zondag = schatReizigers(op('2026-12-27T08:00:00+01:00'), []);
  expect(spits).toBeGreaterThan(45);
  expect(nacht).toBeLessThan(6);
  expect(zondag).toBeLessThan(spits / 2);
});

it('wordt drukker vlak voor een echt vertrek, maar nooit te vol', () => {
  const middag = op('2026-12-28T11:00:00+01:00');
  const straks = (minuten: number) => [{ spoor: '1', verwacht: new Date(middag + minuten * 60_000).toISOString() }];
  expect(schatReizigers(middag, straks(1))).toBeGreaterThan(schatReizigers(middag, straks(30)));
  expect(schatReizigers(SPITS, [{ spoor: '1', verwacht: new Date(SPITS).toISOString() }])).toBeLessThanOrEqual(MEESTE);
});

it('telt alleen treinen van dat spoor die nog niet weg zijn', () => {
  const trein = (minuten: number) => [{ spoor: '2', verwacht: new Date(SPITS + minuten * 60_000).toISOString() }];
  expect(naderend(trein(0), SPITS, ['2'])).toBe(1);
  expect(naderend(trein(0), SPITS, ['1'])).toBe(0);
  expect(naderend(trein(-5), SPITS, ['2'])).toBe(0);
});
