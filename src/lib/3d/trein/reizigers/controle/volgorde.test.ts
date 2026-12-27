import { expect, test } from 'vitest';
import type { Stand } from '../../../wereld/typen';
import { kiesVolgende, staBij, staBijSpeler } from './volgorde';

const zit = (x: number, z: number, hoek = Math.PI / 2, y = 1): Stand => ({ x, y, z, hoek });
const zelf = (een: Stand) => een;

test('de conducteur neemt eerst wie dichtbij zit, loopt dan door, en gaat pas later naar de andere verdieping', () => {
  const mensen = [zit(4, 1), zit(9, -1), zit(6, 1, 0, 3), zit(-2, 1)];
  const volgorde: number[] = [];
  let [hier, over, richting] = [{ x: 3, y: 1, z: 0 }, [...mensen], 1];
  while (over.length > 0) {
    const wie = kiesVolgende(over, zelf, hier, richting)!;
    richting = Math.sign(wie.x - hier.x) || richting;
    [hier, over] = [{ ...wie, z: 0 }, over.filter((een) => een !== wie)];
    volgorde.push(mensen.indexOf(wie));
  }
  expect(volgorde.slice(0, 2)).toEqual([0, 1]);
  expect(volgorde).toHaveLength(4);
  expect(kiesVolgende([], zelf, hier, 1)).toBeNull();
});

test('hij staat altijd in het gangpad, met zijn gezicht naar wie aan de beurt is', () => {
  const klanten = [zit(10, 0.65), zit(10, -1.1), zit(10, 1.1, -Math.PI / 2), zit(10, 0.8, 0), zit(10, 0), zit(10, 0.1, 0)];
  for (const klant of klanten) {
    const plek = staBij(klant, { x: 5, y: 1, z: 0 });
    expect(plek.z).toBeCloseTo(0);
    const naar = Math.atan2(klant.x - plek.x, plek.z - klant.z);
    expect(Math.cos(naar - plek.hoek)).toBeGreaterThan(0.75);
    expect(Math.hypot(plek.x - klant.x, plek.z - klant.z)).toBeGreaterThan(0.55);
  }
});

test('bij jou staat hij een stap verder, maar wel zo dat hij bij je pas kan', () => {
  for (const ik of [zit(10, 0.65), zit(10, -1.1), zit(10, 1.1, -Math.PI / 2)]) {
    const plek = staBijSpeler(ik, { x: 5, y: 1, z: 0 });
    const ver = Math.hypot(plek.x - ik.x, plek.z - ik.z);
    expect(plek.z).toBeCloseTo(0);
    expect(ver).toBeGreaterThan(1.1);
    expect(ver).toBeLessThan(1.6);
    // Recht naar je toe, en voor je: nooit achter je rug.
    expect(plek.hoek).toBeCloseTo(Math.atan2(ik.x - plek.x, plek.z - ik.z));
    expect((plek.x - ik.x) * Math.sin(ik.hoek)).toBeGreaterThan(0.8);
  }
});
