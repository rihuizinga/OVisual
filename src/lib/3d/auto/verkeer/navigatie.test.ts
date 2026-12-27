import { expect, it } from 'vitest';
import type { RustigeNavigatie } from '../../navigatie';
import { metAutos, type Rijdend } from './navigatie';

// Een lege vlakte, met één auto die naar het noorden staat.
const leeg = {
  botst: () => false,
  stap: (van: { x: number; y: number; z: number }, dx: number, dz: number) => ({ ...van, x: van.x + dx, z: van.z + dz }),
} as unknown as RustigeNavigatie;
const auto: Rijdend = { x: 0, y: 0, z: 0, langs: [0, -1], halfLang: 2, halfBreed: 0.9 };
const straat = metAutos(leeg, () => [auto]);

it('houdt je tegen bij een rijdende auto en laat je er schuin langs schuiven', () => {
  const naast = { x: 1.2, y: 0, z: 0 };
  expect(straat.stap(naast, -0.2, 0, 0.25)).toEqual(naast);
  expect(straat.stap(naast, -0.2, 0.2, 0.25)).toMatchObject({ x: 1.2, z: 0.2 });
  expect(straat.stap(naast, 0.2, 0, 0.25)).toMatchObject({ x: 1.4 });
});

it('laat je er altijd uit als je er toch in staat', () => {
  expect(straat.stap({ x: 0.5, y: 0, z: 0 }, 0.1, 0, 0.25)).toMatchObject({ x: 0.6 });
});

it('geldt niet voor wie eronderdoor of erboven loopt', () => {
  expect(straat.botst({ x: 0, y: -5, z: 0 }, 0.25)).toBe(false);
  expect(straat.botst({ x: 0, y: 0, z: 0 }, 0.25)).toBe(true);
});
