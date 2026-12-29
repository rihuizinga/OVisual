import { expect, test } from 'vitest';
import type { Houding } from '../typen';
import { maakLijf } from './lijf';

const BEELD_S = 1 / 60;
const houding = (koers?: number): Houding =>
  ({ x: 0, y: 0, z: 0, hoek: 0.5, gebaar: 'rennen', snelheid: 3, ...(koers !== undefined && { koers }) });

function speel(lijf: ReturnType<typeof maakLijf>, koers: number | undefined, opTrap = false, sec = 0.5) {
  let na = houding(koers);
  let verst = 0;
  for (let t = 0; t < sec; t += BEELD_S) {
    na = lijf(houding(koers), BEELD_S, opTrap);
    verst = Math.max(verst, Math.abs(na.hoek - 0.5));
  }
  return { hoek: na.hoek - 0.5, achteruit: na.achteruit ?? false, verst };
}

test('opzij draait je lijf mee, achteruit blijft het vooruit kijken en gaan alleen de stappen terug', () => {
  const lijf = maakLijf();
  expect(speel(lijf, Math.PI / 2)).toMatchObject({ hoek: expect.closeTo(Math.PI / 2), achteruit: false });
  expect(speel(lijf, Math.PI)).toMatchObject({ hoek: expect.closeTo(0), achteruit: true });
  expect(speel(lijf, (-3 * Math.PI) / 4)).toMatchObject({ hoek: expect.closeTo(Math.PI / 4), achteruit: true });
  expect(speel(lijf, undefined)).toMatchObject({ hoek: expect.closeTo(0), achteruit: false });
});

test('van welke kant naar welke kant ook, je ziet nooit je eigen gezicht', () => {
  const kanten = [0, 1, 2, 3, 4, 5, 6, 7].map((nr) => ((nr - 3) * Math.PI) / 4);
  for (const van of kanten) for (const naar of kanten) {
    const lijf = maakLijf();
    speel(lijf, van);
    expect(speel(lijf, naar).verst).toBeLessThan(Math.PI / 2 + 0.01);
  }
});

test('op een trap draai je je om, want achterstevoren stap je naast de trede', () => {
  expect(speel(maakLijf(), Math.PI, true)).toMatchObject({ hoek: expect.closeTo(Math.PI), achteruit: false });
});
