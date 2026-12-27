import { expect, test, vi } from 'vitest';
import { maakOpruimlijst } from './opruimlijst';

test('de laatste gaat het eerst weg, en wat al eerder weg was niet nog eens', () => {
  const volgorde: string[] = [];
  const lijst = maakOpruimlijst();
  const [een, twee, drie] = ['een', 'twee', 'drie'].map((naam) => lijst.bewaar({ opruimen: vi.fn(() => void volgorde.push(naam)) }));
  lijst.eerder(twee!);
  lijst.eerder(twee!);
  expect(volgorde).toEqual(['twee']);
  lijst.opruimen();
  lijst.opruimen();
  expect(volgorde).toEqual(['twee', 'drie', 'een']);
  for (const { opruimen } of [een!, twee!, drie!]) expect(opruimen).toHaveBeenCalledOnce();
});
