import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { buurtindex } from './buurtindex';
import { inCirkel } from './vormen';

test('de vakken geven dezelfde straat in dezelfde volgorde, ook op de grens en bij terugrijden', () => {
  const delen = Array.from({ length: 875 }, (_, i): Punt[] => {
    const x = (i % 35 - 17) * 25, z = (Math.floor(i / 35) - 12) * 21;
    return [[x, z], [x + (i % 19 ? 32 : 2000), z + 28]];
  });
  const zoek = buurtindex(delen, p => p);
  for (const x of [-500, -100, -1, 0, 100, 349, 2400, -100]) {
    for (const straal of [60, 150]) {
      const midden: Punt = [x, -100];
      expect(zoek(midden, straal)).toEqual(delen.filter(p => inCirkel(p, midden, straal)));
    }
  }
});
