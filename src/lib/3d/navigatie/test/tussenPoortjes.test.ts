import { expect, test, vi } from 'vitest';
import { maakDelft, zetKlok } from '../../winkel/station/test/delfthulp';
import { poortmaat } from '../vloeren/poort';

test('wie klem tussen twee poortjes staat, vindt altijd een weg naar de andere kant', () => {
  zetKlok('2026-12-28T08:00:00+01:00');
  const { navigatie, station, opruimen } = maakDelft(6, 1, false, true);
  const poorten = station.vloeren.filter(({ id, poort }) => poort && /^poortje-/.test(id));
  const vast: string[] = [];
  let geprobeerd = 0;
  for (const vloer of poorten) {
    const { x, z, rx, rz, diep, breed } = poortmaat(vloer);
    const punt = (langs: number, opzij: number) => ({ x: x + rx * langs - rz * opzij, y: 0, z: z + rz * langs + rx * opzij });
    for (const kant of [-1, 1]) {
      for (const opzij of [-breed - 0.06, breed + 0.06]) {
        const plek = punt(kant * (diep - 0.16), opzij);
        if (!navigatie.vloerBij(plek)) continue;
        geprobeerd++;
        if (!navigatie.route(plek, punt(-kant * 6, 0), { metKaart: true })) vast.push(`${vloer.id} ${kant} ${opzij.toFixed(2)}`);
      }
    }
  }
  expect(geprobeerd).toBeGreaterThan(10);
  expect(vast).toEqual([]);
  opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
