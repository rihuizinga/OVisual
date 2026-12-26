import { expect, test, vi } from 'vitest';
import type { Lusbron } from '@/lib/3d/geluid/typen';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { maakSpoorEnWater } from './spoorEnWater';

const roep = <T>(x: T | (() => T) | undefined) => (typeof x === 'function' ? (x as () => T)() : x);

function proef() {
  const ik: Plaats = { x: 0, y: 0, z: 0 };
  const lussen = new Set<Lusbron>();
  const klank = maakSpoorEnWater({
    speel: vi.fn(),
    voegToe(bron) {
      lussen.add(bron);
      return () => void lussen.delete(bron);
    },
  }, () => ik);
  return { ik, lussen, klank };
}

test('langs een gracht loopt het kabbelen met je mee', () => {
  const { ik, lussen, klank } = proef();
  const weg = klank.voegGrachtToe([[{ x: 5, y: -1, z: -50 }, { x: 5, y: -1, z: 50 }], [{ x: 90, y: -1, z: 0 }]], [{ x: 5, y: -1, z: 8 }]);
  const [water, eend] = [...lussen];
  expect(roep(water!.plek)).toMatchObject({ x: 5, z: 0 });
  ik.z = 30;
  expect(roep(water!.plek)).toMatchObject({ x: 5, z: 30 });
  ik.x = 80;
  expect(roep(water!.plek)).toMatchObject({ x: 90, z: 0 });
  expect(eend!.soort).toBe('eenden');
  weg();
  expect(lussen.size).toBe(0);
});

test('zonder water is er niets te horen', () => {
  const { lussen, klank } = proef();
  klank.voegGrachtToe([]);
  expect((roep([...lussen][0]!.plek) as Plaats).y).toBeLessThan(-900);
});

test('een tram zingt alleen in de bocht, en klinkt binnen of buiten', () => {
  const { lussen, klank } = proef();
  const tram = { plek: { x: 9, y: 0, z: 0 }, snelheid: 6, inBocht: false, binnen: false };
  const weg = klank.volgTram(1, () => tram);
  const klinkt = () => [...lussen].filter(({ sterkte, volume }) => Number(roep(sterkte)) * Number(roep(volume)) > 0)
    .map(({ soort, zone }) => `${soort} ${zone}`);
  expect(klinkt()).toEqual(['tram station']);
  tram.inBocht = true;
  expect(klinkt()).toEqual(['tram station', 'boogpiep station']);
  tram.binnen = true;
  expect(klinkt()).toEqual(['tram trein', 'boogpiep trein']);
  weg();
  expect(lussen.size).toBe(0);
});
