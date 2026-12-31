import { Group } from 'three';
import { expect, test, vi } from 'vitest';
import { schoolpunten } from '@/lib/leven/scholen';
import { maakSchoolpoorten } from './schoolpoort';

const midden = { lat: 52.0067, lng: 4.3565 };
test('alleen lopend door de drempel, na terugkeer eerst afstand nemen', () => {
  const ctx = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  try {
    for (const p of schoolpunten(midden)) {
      const anker = new Group();
      const station = { code: 'DT', midden, grond: () => 0, straat: { ligt: () => true, landing: (plek: unknown) => plek } };
      const poort = maakSchoolpoorten(station as unknown as Parameters<typeof maakSchoolpoorten>[0], anker);
      expect(poort.ververs({ ...p, y: 0 }, true)).toBe(p.letter + ':loop');
      const hier = poort.doel()!;
      expect(poort.ververs(hier, false)).toBeNull();
      expect(poort.ververs(hier, true)).toBe(p.letter + ':binnen');
      expect(poort.ververs({ ...hier, x: hier.x + 2 }, true)).toBe(p.letter + ':binnen');
      expect(poort.ververs({ ...hier, x: hier.x + 3 }, true)).toBe(p.letter + ':open');
      expect(anker.children).toHaveLength(1);
      poort.opruimen();
      expect(anker.children).toHaveLength(0);
    }
  } finally { ctx.mockRestore(); }
});
