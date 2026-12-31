import { expect, test } from 'vitest';
import { vrij, ruimte, type Grens } from './bouw';
import { terrein } from './terrein';
import { school, reparatie, waar, startZ, buiten } from './route';

function pad(g: Grens[], x: number, z: number, eindX: number, eindZ: number) {
  const n = Math.ceil(10 * Math.hypot(eindX - x, eindZ - z));
  for (let i = 0; i <= n; i++) {
    const a = x + (eindX - x) * i / n;
    const b = z + (eindZ - z) * i / n;
    if (!vrij(g, a, b)) throw new Error('Geblokkeerd op ' + a + ', ' + b);
  }
}

test('Westplantsoen vanaf het plein tot het bord, de kantine en de koffiehoek', () => {
  const g = terrein(false);
  pad(g, 0, 21, 0, -46);
  for (const z of [-17, -23, -29]) for (const s of [-1, 1]) pad(g, 0, z, 11 * s, z);
  pad(g, 0, -42.6, 9, -42.6);
  pad(g, 0, -45, 7.3, -45);
  pad(g, 7.3, -45, 7.3, -51);
  pad(g, 7.3, -51, 9, -51);
  expect(ruimte({ x: 9, z: -51 })).toBe('Medewerkerskamer');
  expect(vrij(g, 4, 0)).toBe(false);
  expect(vrij(g, 2, -15)).toBe(false);
});
test('Pootstraat via de binnenplaats linksaf tot bij de radio', () => {
  const g = terrein(true);
  pad(g, 0, 21, 0, 5);
  pad(g, 0, 5, -11, 5);
  expect(vrij(g, 4, 16)).toBe(false);
  expect(vrij(g, -4, 7)).toBe(false);
});

test('alle kaartknoppen landen op vrije plekken met de juiste activiteit', () => {
  for (const techniek of [false, true]) {
    const g = terrein(techniek);
    const punten = techniek ? reparatie : school;
    for (const punt of punten) {
      expect(vrij(g, punt.x, punt.z)).toBe(true);
      expect(waar(punt, techniek).naam).toBe(punt.naam);
    }
    const acties = punten.map(p => waar(p, techniek).actie).filter(Boolean);
    expect(acties.join('|')).toBe(techniek ? 'Radio repareren' :
      'Koffiepauze|Broodje kopen|Even uitrusten|Licht mengen|Maat vullen|Robot besturen|Voor de klas|Boek lezen');
  }
});

test('vanuit Delft begint de wandeling net binnen en kun je door beide poorten terug', () => {
  for (const techniek of [true, false]) {
    const z = startZ(techniek, true);
    expect(buiten(techniek, z)).toBe(false);
    pad(terrein(techniek), 0, z, 0, z + 2.4);
    expect(buiten(techniek, z + 2.4)).toBe(true);
    expect(startZ(techniek, false)).toBe(21);
  }
});
