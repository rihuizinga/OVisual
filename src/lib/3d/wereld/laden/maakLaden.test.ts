import { expect, test, vi } from 'vitest';
import type { Luisteraars } from '../bouw/luisteraars';
import type { Wereldbouw } from '../spel/bouwWereld';
import { maakLaden, UITGECHECKT, type Beginstand } from './maakLaden';

function berichten(stand: Beginstand): string[] {
  const speler = { stand: () => ({ x: 0, y: 0, z: 0, hoek: 0 }) };
  const bouw = { speler, kijker: { kijk: { hoek: 0 } }, station: { midden: { lat: 52, lng: 4 } } };
  const bijBericht = vi.fn();
  maakLaden(bouw as unknown as Wereldbouw, stand, { bijBericht } as unknown as Luisteraars);
  return bijBericht.mock.calls.flat();
}

test('was je ingecheckt en koos je een andere plek, dan hoor je dat je bent uitgecheckt, ook bij een station', () => {
  expect(berichten({ begin: { id: 'DT', uitgecheckt: true } })).toEqual([UITGECHECKT]);
  expect(berichten({ begin: { id: 'DT:Markt', uitgecheckt: true } })).toEqual([UITGECHECKT]);
  expect(berichten({ begin: { id: 'DT' } })).toEqual([]);
});

test('kom je later terug op je eigen plek, dan hoor je dat niet nog eens', () => {
  expect(berichten({ begin: { id: 'DT', uitgecheckt: true }, terug: {} as Beginstand['terug'] })).toEqual([]);
});
