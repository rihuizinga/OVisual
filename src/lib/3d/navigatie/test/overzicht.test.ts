import { expect, it } from 'vitest';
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
  for (let keer = 0; keer < 2; keer++) {
    const lijn = (await zoek(overzicht, [5, 5], [5, 25]))!;
    overzicht.blokkeer(lijn.filter(([x, z]) => x < 70 && z > 11 && z < 19));
  }
  const anders = (await zoek(overzicht, [5, 5], [5, 25]))!;
  expect(Math.max(...anders.map(([x]) => x))).toBeGreaterThan(175);
});

it('geeft niets als er geen weg is', async () => {
  expect(await zoek(maak(kades.slice(0, 2)), [5, 5], [5, 25])).toBeNull();
});
