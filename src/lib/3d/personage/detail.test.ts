import { expect, test } from 'vitest';
import { maakDetailkeuze, type Zichtbaar } from './detail';

const rij = (aantal: number, uit: number): Zichtbaar[] =>
  Array.from({ length: aantal }, (_, i) => ({ x: i * uit, y: 0, z: 0, detail: 4, schaduw: false }));
const IK = { x: 0, y: 0, z: 0 };

test('in een volle hal krijgen alleen de dichtstbijzijnde mensen veel detail en een schaduw', () => {
  const mensen = rij(150, 0.05);
  maakDetailkeuze(150)(mensen, IK);
  const tel = (d: number) => mensen.filter((p) => p.detail === d).length;
  expect(tel(0)).toBeLessThanOrEqual(3);
  expect(tel(0) + tel(1)).toBeLessThanOrEqual(13);
  expect(tel(3)).toBeGreaterThan(120);
  expect(mensen.filter((p) => p.schaduw).length).toBeLessThanOrEqual(15);
  expect(mensen[0]!.detail).toBe(0);
});

test('wie op de grens staat, flikkert niet heen en weer', () => {
  const mensen = rij(1, 0);
  const kies = maakDetailkeuze(1);
  mensen[0]!.x = 4.9;
  expect(kies(mensen, IK)).toBe(true);
  for (const x of [5.1, 4.95, 5.2, 4.9]) {
    mensen[0]!.x = x;
    expect(kies(mensen, IK)).toBe(false);
  }
  mensen[0]!.x = 6;
  expect(kies(mensen, IK)).toBe(true);
});

test('met minder detail wordt iemand eerder eenvoudig, maar de schaduw blijft', () => {
  const kiesVan = (mate?: number) => {
    const mensen = [{ x: 10, y: 0, z: 0, detail: 4 as const, schaduw: false }] as Zichtbaar[];
    maakDetailkeuze(1, mate)(mensen, IK);
    return mensen[0]!;
  };
  expect(kiesVan()).toMatchObject({ detail: 1, schaduw: true });
  expect(kiesVan(0.4)).toMatchObject({ detail: 2, schaduw: true });
});

test('zuinig: niemand krijgt de volle vorm, ook niet van dichtbij', () => {
  const mensen = rij(60, 0.1);
  maakDetailkeuze(60, 1, true)(mensen, IK);
  const tel = (d: number) => mensen.filter((p) => p.detail === d).length;
  expect(tel(0)).toBe(0);
  expect(mensen[0]!.detail).toBe(1);
  expect(tel(1)).toBeLessThanOrEqual(5);
  expect(tel(3)).toBeGreaterThan(45);
});
