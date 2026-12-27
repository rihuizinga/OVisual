import { describe, expect, test } from 'vitest';
import { maakBeeld, maakBeeldInStapjes } from './index';

const as = (plek: Float32Array, k: 0 | 1 | 2) => Array.from({ length: plek.length / 3 }, (_, i) => plek[i * 3 + k]!);

describe.each([
  ['dichtbij', 12_000],
  ['midden', 5000],
  ['ver', 1400],
] as const)('Hugo de Groot, maat %s', (maat, hooguit) => {
  const { plek, normaal, index, sier } = maakBeeld('hugo', maat);

  test('staat met zijn voeten op de grond en is zo groot als een mens', () => {
    const y = as(plek, 1);
    expect(Math.min(...y)).toBeGreaterThan(-0.02);
    expect(Math.min(...y)).toBeLessThan(0.06);
    expect(Math.max(...y)).toBeGreaterThan(1.7);
    expect(Math.max(...y)).toBeLessThan(1.85);
  });

  const hoeken = Array.from({ length: plek.length / 3 }, (_, i) => [plek[i * 3]!, plek[i * 3 + 1]!, plek[i * 3 + 2]!] as const);

  test('houdt een open boek voor zijn borst, met allebei de handen erbij', () => {
    const boek = hoeken.filter(([, y, z]) => y > 0.95 && y < 1.3 && z > 0.3);
    expect(boek.length).toBeGreaterThan(5);
    expect(Math.max(...boek.map(([x]) => x)) - Math.min(...boek.map(([x]) => x))).toBeGreaterThan(0.12);
    // Er hangt geen arm omlaag: op heuphoogte steekt er niets buiten de toga uit.
    const heup = hoeken.filter(([, y]) => y > 0.72 && y < 0.92).map(([x]) => Math.abs(x));
    expect(Math.max(...heup)).toBeLessThan(0.34);
  });

  test('zet zijn linkerbeen naar voren, met de schoen vlak op de sokkel', () => {
    const schoen = hoeken.filter(([, y]) => y < 0.08).reduce((a, b) => (b[2] > a[2] ? b : a));
    expect(schoen[0]).toBeGreaterThan(0.05);
    expect(schoen[2]).toBeGreaterThan(0.33);
    expect(schoen[2]).toBeLessThan(0.46);
  });

  test('is één gewone vorm met kloppende driehoeken en richtingen', () => {
    expect(index.length / 3).toBeLessThan(hooguit);
    expect(sier.length).toBe(plek.length / 3);
    expect(index.reduce((hoogst, i) => Math.max(hoogst, i), 0)).toBe(sier.length - 1);
    expect(plek.every(Number.isFinite)).toBe(true);
    for (let i = 0; i < normaal.length; i += 3) expect(Math.hypot(normaal[i]!, normaal[i + 1]!, normaal[i + 2]!)).toBeCloseTo(1, 3);
  });

  test('de driehoeken wijzen dezelfde kant op als hun richting', () => {
    let goed = 0;
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t]! * 3, index[t + 1]! * 3, index[t + 2]! * 3];
      const [ux, uy, uz] = [0, 1, 2].map((k) => plek[b + k]! - plek[a + k]!) as [number, number, number];
      const [vx, vy, vz] = [0, 1, 2].map((k) => plek[c + k]! - plek[a + k]!) as [number, number, number];
      const [nx, ny, nz] = normaal.subarray(a, a + 3) as unknown as [number, number, number];
      if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0) goed++;
    }
    expect(goed / (index.length / 3)).toBeGreaterThan(0.95);
  });
});

test('in stapjes komt er precies hetzelfde beeld uit, ook met iets anders ertussendoor', () => {
  const werk = maakBeeldInStapjes('hugo');
  let stap = werk.next();
  let stappen = 0;
  for (; !stap.done; stap = werk.next()) if (++stappen === 20) maakBeeld('hugo', 'ver');
  expect(stappen).toBeGreaterThan(40);
  expect(stap.value).toEqual(maakBeeld('hugo'));
});

describe.each(['wachterlinks', 'wachterrechts', 'justitia'] as const)('beeld van het stadhuis: %s', (soort) => {
  const { plek, normaal, index, sier } = maakBeeld(soort);
  const mooi = [...sier.keys()].filter((i) => sier[i] === 1).map((i) => [plek[i * 3]!, plek[i * 3 + 1]!, plek[i * 3 + 2]!] as const);

  test('is licht, heel en staat op de grond', () => {
    expect(index.length / 3).toBeLessThan(1900);
    expect(plek.every(Number.isFinite) && normaal.every(Number.isFinite)).toBe(true);
    const laagst = Math.min(...as(plek, 1));
    expect(laagst).toBeGreaterThan(-0.03);
    expect(laagst).toBeLessThan(0.06);
  });

  test('houdt vast wat erbij hoort, aan de goede kant voor wie ernaar kijkt', () => {
    const hoogst = mooi.reduce((a, b) => (b[1] > a[1] ? b : a));
    expect(hoogst[1]).toBeGreaterThan(2);
    // Het zwaard en de staf links zitten in de rechterhand van het beeld: voor de kijker links.
    expect(Math.sign(hoogst[0])).toBe(soort === 'wachterrechts' ? 1 : -1);
    if (soort === 'justitia') expect(mooi.some(([x, y]) => x > 0.5 && y < 1.3)).toBe(true);
    else expect(mooi.some(([, y]) => y < 0.01)).toBe(true);
  });
});
