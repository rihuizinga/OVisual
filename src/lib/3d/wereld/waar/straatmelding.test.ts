import { expect, test, vi } from 'vitest';
import { maakStraatmelding, STRATEN_LADEN } from './straatmelding';

const houding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 } as const;

test('je hoort pas dat de straten nog laden als je tegen de rand loopt, en niet elk beeld opnieuw', () => {
  const bericht = vi.fn();
  let laadt = true;
  const meld = maakStraatmelding(() => (laadt ? STRATEN_LADEN : null), bericht);
  const speel = (sec: number, stuurt: boolean, snelheid = 0) => {
    for (let t = 0; t < sec; t += 0.1) meld(0.1, { ...houding, snelheid }, stuurt);
  };
  speel(3, false);
  speel(3, true, 7);
  expect(bericht).not.toHaveBeenCalled();
  speel(3, true);
  expect(bericht).toHaveBeenCalledExactlyOnceWith(STRATEN_LADEN);
  laadt = false;
  speel(20, true);
  expect(bericht).toHaveBeenCalledOnce();
});
