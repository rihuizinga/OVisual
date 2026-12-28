import { afterEach, expect, test } from 'vitest';
import { laadGesprekken } from '@/gesprekken';
import { bewaarVoortgang, geefAanwijzing, isEinde, leesVoortgang, rondleidingBij } from '.';

afterEach(() => sessionStorage.clear());
const lijn = (...punten: [number, number][]) => punten.map(([x, z]) => ({ x, z }));

test('zegt welke kant je op moet, en over hoeveel meter', () => {
  const rechtsaf = lijn([0, 0], [0, -40], [50, -40]);
  expect(geefAanwijzing(rechtsaf, 0)).toEqual({ soort: 'rechts', tekst: 'Over 40 meter rechtsaf' });
  expect(geefAanwijzing(lijn([0, 0], [0, -40], [-50, -40]), 0).tekst).toBe('Over 40 meter linksaf');
  expect(geefAanwijzing(lijn([0, 0], [0, -8], [50, -8]), 0).tekst).toBe('Zo meteen rechtsaf');
  expect(geefAanwijzing(lijn([0, 0], [0, -120]), 0)).toEqual({ soort: 'rechtdoor', tekst: 'Rechtdoor, nog 120 meter' });
  expect(geefAanwijzing(lijn([0, 0], [0, -12]), 0).soort).toBe('bijna');
});

test('kijk je een andere kant op, dan hoor je dat eerst', () => {
  const noord = lijn([0, 0], [0, -100]);
  expect(geefAanwijzing(noord, Math.PI).tekst).toBe('Draai je om');
  expect(geefAanwijzing(noord, -Math.PI / 2).tekst).toBe('Ga hier rechtsaf');
  expect(geefAanwijzing(noord, Math.PI / 2).tekst).toBe('Ga hier linksaf');
});

test('een slinger om een boom is geen bocht', () => {
  expect(geefAanwijzing(lijn([0, 0], [0, -30], [2, -33], [2, -36], [0, -39], [0, -80]), 0).soort).toBe('rechtdoor');
});

test('onthoudt de halte, alleen bij dit station en zolang die bestaat', () => {
  expect(leesVoortgang('DT', 5)).toBeNull();
  bewaarVoortgang('DT', 2);
  expect(leesVoortgang('DT', 5)).toBe(2);
  expect(leesVoortgang('DT', 2)).toBeNull();
  expect(leesVoortgang('UT', 5)).toBeNull();
  bewaarVoortgang('DT', null);
  expect(leesVoortgang('DT', 5)).toBeNull();
});

test('bij elke halte hoort een verhaal van de gids, en elk verhaal eindigt met verder of stoppen', async () => {
  expect(rondleidingBij('UT')).toBeNull();
  const { begin, haltes } = rondleidingBij('DT')!;
  const alles = await laadGesprekken();
  for (const id of [begin, ...haltes.map(({ verhaal }) => verhaal)]) {
    const verhaal = alles.find((deel) => deel.id === id);
    expect(verhaal?.rol, id).toBe('gids');
    const eindes = Object.entries(verhaal!.knopen).filter(([, { keuzes }]) => keuzes.length === 0).map(([naam]) => naam);
    expect(eindes.sort(), id).toEqual(['stoppen', 'verder']);
    expect(eindes.every(isEinde)).toBe(true);
  }
  // Andersom ook: geen verhaal dat je nooit hoort.
  expect(alles.filter(({ rol }) => rol === 'gids')).toHaveLength(haltes.length + 1);
});
