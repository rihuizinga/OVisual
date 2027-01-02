import { expect, test } from 'vitest';
import { vrij, type Grens } from './bouw';
import { buiten, OMTREK, reparatie, school, start, waar } from './route';
import { terrein } from './terrein';

const MAAS = 0.3;

/** Overal waar je lopend kunt komen vanaf een plek, op een raster. */
function bereik(grenzen: Grens[], van: { x: number; z: number }, mag: (x: number, z: number) => boolean) {
  const gezien = new Set<string>();
  const rij: [number, number][] = [[0, 0]];
  while (rij.length > 0) {
    const [i, j] = rij.pop()!;
    const sleutel = i + ',' + j;
    const [x, z] = [van.x + i * MAAS, van.z + j * MAAS];
    if (gezien.has(sleutel) || !mag(x, z) || !vrij(grenzen, x, z)) continue;
    gezien.add(sleutel);
    rij.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return (p: { x: number; z: number }) => [0, 1].some((a) => [0, 1].some((b) =>
    gezien.has((Math.floor((p.x - van.x) / MAAS) + a) + ',' + (Math.floor((p.z - van.z) / MAAS) + b))));
}

for (const techniek of [false, true]) {
  const naam = techniek ? 'Krakeelpolderweg' : 'Westplantsoen';
  const punten = techniek ? reparatie : school;

  test(`${naam}: vanaf de straat loop je door de voordeur naar elke ruimte`, { timeout: 60_000 }, () => {
    const grenzen = terrein(techniek);
    const kom = bereik(grenzen, start(techniek, false), () => true);
    for (const punt of punten) {
      expect(vrij(grenzen, punt.x, punt.z), punt.naam).toBe(true);
      expect(waar(punt, techniek).naam).toBe(punt.naam);
      expect(kom(punt), punt.naam).toBe(true);
    }
    const { x1, x2, z1, z2 } = OMTREK[techniek ? 'K' : 'W'];
    for (const [x, z] of [[x1, 0], [x2, 0], [0, z1], [0, z2]] as const) expect(vrij(grenzen, x, z)).toBe(false);
  });

  test(`${naam}: uit de stad sta je binnen, kun je overal bij en stap je door de deur weer naar buiten`, { timeout: 60_000 }, () => {
    const grenzen = terrein(techniek);
    const begin = start(techniek, true);
    expect(buiten(techniek, begin)).toBe(false);
    const kom = bereik(grenzen, begin, (x, z) => !buiten(techniek, { x, z }));
    for (const punt of punten) if (!['Schoolplein', 'Pootstraat', 'Binnenplaats'].includes(punt.naam)) expect(kom(punt),
      punt.naam).toBe(true);
    for (let z = begin.z; z < 1; z += 0.1) expect(vrij(grenzen, begin.x, z)).toBe(true);
    expect(buiten(techniek, { x: begin.x, z: 1 })).toBe(true);
  });
}

test('elke activiteit is vanaf haar eigen ruimte te bereiken', () => {
  const acties = new Set<string>();
  for (const techniek of [false, true]) {
    const grenzen = terrein(techniek);
    const { x1, x2, z1, z2 } = OMTREK[techniek ? 'K' : 'W'];
    for (let x = x1; x < x2; x += 0.5) for (let z = z1; z < z2; z += 0.5) {
      const { actie } = waar({ x, z }, techniek);
      if (actie && vrij(grenzen, x, z)) acties.add(actie);
    }
  }
  expect([...acties].sort()).toEqual(['Boek lezen', 'Broodje kopen', 'Even uitrusten', 'Koffiepauze', 'Licht mengen', 'Maat vullen',
    'Radio repareren', 'Robot besturen', 'Voor de klas']);
});
