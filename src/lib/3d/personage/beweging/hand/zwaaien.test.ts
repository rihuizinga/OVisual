import { describe, expect, test } from 'vitest';
import { GEWOON, maakAard } from '../aard';
import { ARM, POSE, POSE_MAAT } from '../pose';
import { zwaaiArmen } from './zwaaien';

const GRAAD = 180 / Math.PI;
/** Eén schrede van de rechterarm: bovenarm en onderarm in graden naar voren vanaf recht omlaag. */
function schrede(snelheid: number, ren = 0, aard = GEWOON) {
  const p = new Float32Array(POSE_MAAT);
  return Array.from({ length: 60 }, (_, i) => {
    zwaaiArmen(p, i / 60, snelheid, ren, 0, aard);
    const boven = p[POSE.armR + ARM.heffen]! * GRAAD;
    const elleboog = p[POSE.armR + ARM.elleboog]! * GRAAD;
    return { boven, elleboog, onder: boven + elleboog, vingers: p[POSE.armR + ARM.vingers]! };
  });
}

describe('armen bij rustig lopen', () => {
  test.each([0.8, 1, 1.2, 1.4, 1.6])('hangen los bij %f m/s, bij iedereen', (tempo) => {
    for (let eigen = 0; eigen < 1; eigen += 0.05) {
      const beelden = schrede(tempo, 0, maakAard(eigen));
      const boven = beelden.map((b) => b.boven);
      // De hand komt niet verder dan voor de broekzak, en de arm gaat verder terug dan naar voren.
      expect(Math.max(...beelden.map((b) => b.onder))).toBeLessThan(45);
      expect(-Math.min(...boven)).toBeGreaterThan(Math.max(...boven));
      for (const b of beelden) {
        expect(b.elleboog).toBeGreaterThan(1);
        expect(b.vingers).toBeGreaterThan(0.8);
      }
    }
  });

  test('wie harder gaat, zwaait verder', () => {
    const slag = (tempo: number) => Math.max(...schrede(tempo).map((b) => b.boven)) - Math.min(...schrede(tempo).map((b) => b.boven));
    expect(slag(1.6)).toBeGreaterThan(slag(1) * 1.2);
    expect(slag(1)).toBeGreaterThan(15);
  });
});

test('bij het rennen blijven de ellebogen gebogen', () => {
  for (const { elleboog } of schrede(4, 1)) expect(elleboog).toBeGreaterThan(65);
});
