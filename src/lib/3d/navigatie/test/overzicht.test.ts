import { expect, it, vi } from 'vitest';
import { maakOverzicht, type Overzicht } from '../index';
import { vierkant } from './hulp';

/** Twee kades met een gracht ertussen: een brug vlakbij via de rijbaan, en een stoepbrug verderop. */
const kades = [
  { ringen: [vierkant(0, 0, 200, 10)], stoep: true }, { ringen: [vierkant(0, 20, 200, 30)], stoep: true },
  { ringen: [vierkant(60, 9, 64, 21)], stoep: true }, { ringen: [vierkant(180, 9, 184, 21)], stoep: true },
];
const maak = (vlakken = kades) => maakOverzicht([-10, -10, 210, 40], () => vlakken);

async function zoek(overzicht: Overzicht, van: [number, number], naar: [number, number]) {
  const vraag = overzicht.zoek(van, naar);
  for (let i = 0; i < 200; i++) overzicht.werk(4);
  return vraag;
}

it('gaat over de dichtstbijzijnde brug en nooit door het water', async () => {
  const lijn = (await zoek(maak(), [5, 5], [5, 25]))!;
  const water = lijn.filter(([, z]) => z > 11 && z < 19);
  expect(water.length).toBeGreaterThan(1);
  expect(water.every(([x]) => x > 59 && x < 65)).toBe(true);
});

it('neemt een andere brug als je over de eerste toch niet kunt', async () => {
  const overzicht = maak();
  let anders = (await zoek(overzicht, [5, 5], [5, 25]))!;
  for (let keer = 0; keer < 12 && anders.every(([x]) => x < 100); keer++) {
    overzicht.blokkeer(anders.filter(([x, z]) => x < 70 && z > 9 && z < 21));
    anders = (await zoek(overzicht, [5, 5], [5, 25]))!;
  }
  expect(Math.max(...anders.map(([x]) => x))).toBeGreaterThan(175);
});

it('laat de straat aan beide kanten open als je ergens niet kunt oversteken', async () => {
  const overzicht = maak();
  overzicht.blokkeer([[61, 7], [61, 9], [61, 11]]);
  for (const z of [5, 25]) expect(await zoek(overzicht, [5, z], [120, z])).toHaveLength((await zoek(maak(), [5, z], [120, z]))!.length);
});

it('geeft niets als er geen weg is', async () => {
  expect(await zoek(maak(kades.slice(0, 2)), [5, 5], [5, 25])).toBeNull();
});

it('bekijkt elk vakje hoogstens één keer, ook op een groot plein waar elke weg even lang is', async () => {
  const overzicht = maakOverzicht([0, 0, 800, 800], () => [{ ringen: [vierkant(0, 0, 800, 780)], stoep: false }]);
  const vakjes = 400 * 400;
  let hapjes = 0;
  const klok = vi.spyOn(performance, 'now').mockImplementation(() => hapjes++);
  let lijn: unknown;
  void overzicht.zoek([5, 5], [795, 775]).then((uit) => (lijn = uit));
  for (let i = 0; i < 20_000 && lijn === undefined; i++) {
    overzicht.werk(4);
    await Promise.resolve();
  }
  klok.mockRestore();
  expect(lijn).not.toBeUndefined();
  expect(hapjes).toBeLessThan((vakjes / 400) * 6);
});
