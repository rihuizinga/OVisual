import { expect, test, vi } from 'vitest';
import { laadMarktkreten } from '@/gesprekken';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Reiziger } from '../typen';
import { maakKreten } from './kreten';

const kreten = await laadMarktkreten();
const koopman = (soort: string, x: number, gebaar = 'praten') =>
  ({ dienst: 'markt', balie: { soort }, houding: { x, y: 0, z: 0, gebaar } }) as unknown as Reiziger;
const IK = { x: 0, y: 0, z: 0 };

function begin(personeel: readonly Reiziger[], ik = IK) {
  const zeg = vi.fn((_: Reiziger, tekst: string) => tekst.length / 15);
  const tijden: number[] = [];
  const roep = maakKreten({ zeg, bezig: () => false }, maakGemengdToeval(3), () => kreten);
  return {
    zeg, tijden,
    speel(sec: number) {
      for (let t = 0; t < sec; t += 0.1) {
        const eerst = zeg.mock.calls.length;
        roep(0.1, personeel, ik);
        if (zeg.mock.calls.length > eerst) tijden.push(t);
      }
    },
  };
}

test('kooplui roepen om de beurt iets over hun eigen waar, met stilte ertussen en zonder snel te herhalen', () => {
  const { zeg, tijden, speel } = begin([koopman('kaaskraam', 6)]);
  speel(100);
  const gezegd = zeg.mock.calls.map(([, tekst]) => tekst);
  expect(gezegd.length).toBeGreaterThan(3);
  // Pas na zes andere hoor je dezelfde weer.
  gezegd.forEach((tekst, i) => expect(gezegd.slice(Math.max(0, i - 6), i)).not.toContain(tekst));
  for (const tekst of gezegd) expect(kreten.kaaskraam).toContain(tekst);
  for (const [i, tijd] of tijden.slice(1).entries()) expect(tijd - tijden[i]!).toBeGreaterThan(9);
});

test('ook na alle kreten blijft het doorgaan', () => {
  const { zeg, speel } = begin([koopman('kaaskraam', 6)]);
  speel(600);
  expect(zeg.mock.calls.length).toBeGreaterThan(8);
});

test.each([
  ['wie ver weg is', [koopman('kaaskraam', 15)]],
  ['wie iets anders doet', [koopman('kaaskraam', 6, 'pakken')]],
  ['als jij zelf voor een kraam staat', [koopman('kaaskraam', 1.8, 'luisteren'), koopman('broodkraam', 6)]],
  ['als iemand met je praat', [{ ...koopman('kaaskraam', 4), aandacht: {} } as Reiziger, koopman('broodkraam', 6)]],
  ['wie geen koopman is', [{ ...koopman('kaaskraam', 4), dienst: 'gemeente' } as Reiziger]],
])('roept niet: %s', (_, personeel) => {
  const { zeg, speel } = begin(personeel);
  speel(60);
  expect(zeg).not.toHaveBeenCalled();
});
