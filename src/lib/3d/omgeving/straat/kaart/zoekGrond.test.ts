import { expect, test } from 'vitest';
import { maakToeval } from '@/lib/rekenen/toeval';
import type { Punt } from '../../../spoor/spoorpad';
import type { Gronddeel } from '../typen';
import { ligtOp, maakZoeker } from './zoekGrond';

/** Een grillige ring met veel punten, zoals de oever van een vaart. */
const oever = (x: number, z: number, straal: number, punten: number, schok: () => number): Punt[] =>
  Array.from({ length: punten }, (_, i) => {
    const [hoek, ver] = [(i / punten) * Math.PI * 2, straal * (0.6 + 0.4 * schok())];
    return [x + Math.cos(hoek) * ver, z + Math.sin(hoek) * ver];
  });

test('een groot vlak met een eiland geeft overal hetzelfde antwoord als punt voor punt nakijken', () => {
  const toeval = maakToeval(19);
  const ringen = [oever(10, -30, 130, 400, toeval), oever(20, -25, 40, 60, toeval)];
  const vaart = { ringen, peil: 'water' } as unknown as Gronddeel;
  const zoek = maakZoeker([vaart]);
  let binnen = 0;
  for (let i = 0; i < 20_000; i++) {
    // Ook precies op de grens van een vak, want daar gaat zoiets het eerst mis.
    const plek: Punt = [10 + (toeval() - 0.5) * 300, i % 4 ? -30 + (toeval() - 0.5) * 300 : Math.round((toeval() - 0.5) * 14) * 20];
    const goed = ligtOp(plek, ringen);
    binnen += Number(goed);
    if ((zoek(plek) === vaart) !== goed) expect.fail(`anders op ${plek.join()}`);
  }
  expect(binnen).toBeGreaterThan(2000);
});
