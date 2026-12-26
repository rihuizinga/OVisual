import { expect, test } from 'vitest';
import type { Loop } from './helling';
import { bandtrede, opBand, BANDTREDE_M } from './trede';

/** Vlak, schuin omlaag onder dertig graden, en weer vlak. */
const LOOP: Loop = [
  [0, 0],
  [2, 0],
  [2 + 4 * Math.cos(Math.PI / 6), -2],
  [8, -2],
];
const LENGTE = 9.6;

test('een trede die over het begin van de helling heen ligt, is over zijn hele breedte even hoog', () => {
  // Voorheen versprong zo'n trede 2 tot 10 centimeter precies op de lijn waar het vlakke stuk begint.
  for (let gelopen = 0; gelopen < BANDTREDE_M; gelopen += 0.01) {
    for (let k = 0; k < 20; k++) {
      const [midden, hoogte] = opBand(LOOP, gelopen + k * BANDTREDE_M);
      if (hoogte < -1.99 || hoogte === 0) continue;
      for (const naast of [-0.14, 0, 0.14]) {
        const gemeten = bandtrede(LOOP, midden + naast, gelopen, LENGTE).hoogte;
        // De trede erboven mag er een randje overheen liggen, maar lager dan zijn eigen blad is het nergens.
        expect(gemeten).toBeGreaterThanOrEqual(hoogte - 1e-9);
        if (naast >= 0) expect(gemeten).toBeCloseTo(hoogte, 6);
      }
    }
  }
});
