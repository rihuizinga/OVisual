import { expect, test, vi } from 'vitest';
import { marktHindernissen } from './hindernissen';
import { marktInfoborden } from './infoborden';
import * as kerk from './kerk/maten';

const VER = { x: 900, y: 0, z: 0 };

/** Ligt dit punt in de rechthoek? */
const erin = (vlak: readonly (readonly [number, number])[], x: number, z: number) => {
  const kanten = vlak.map(([ax, az], i) => {
    const [bx, bz] = vlak[(i + 1) % vlak.length]!;
    return Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));
  });
  return new Set(kanten).size === 1;
};

test('bij Hugo de Groot lees je wie hij was, vanaf een plek waar je kunt staan', () => {
  const meld = vi.fn();
  expect(marktInfoborden(kerk.PLEK, VER, meld)).toHaveLength(0);
  expect(marktInfoborden({ lat: 52.37, lng: 4.9 }, { x: 0, y: 0, z: 0 }, meld)).toHaveLength(0);
  const hugo = Array.from({ length: 80 }, (_, i) => ({ x: (i % 9) * 10 - 40, y: 0, z: Math.floor(i / 9) * 10 - 40 }));
  const bord = hugo.flatMap((ik) => marktInfoborden(kerk.PLEK, ik, meld))[0]!;
  const [staan, plek] = [bord.sta!(), bord.plek()];
  expect(Math.hypot(staan.x - plek.x, staan.z - plek.z)).toBeLessThan(bord.bereik);
  // Je kijkt naar het bord toe.
  expect(Math.sin(staan.hoek) * (plek.x - staan.x) - Math.cos(staan.hoek) * (plek.z - staan.z)).toBeGreaterThan(0.7);
  for (const { vlak } of marktHindernissen(kerk.PLEK)) expect(erin(vlak, staan.x, staan.z)).toBe(false);
  bord.handelingen()[0]!.doe();
  expect(meld).toHaveBeenCalledWith(expect.stringMatching(/Hugo de Groot.*Delft.*1583.*boekenkist.*Loevestein/));
});
