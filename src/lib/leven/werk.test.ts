import { waag } from './schaduw';
import { expect, test } from 'vitest';
import { beginDag, type Dag } from './dag';
import { oefen, paden, vakken } from './werk';

test.each(vakken.filter((v) => v !== 'Crimineel'))('%s verdient de finale alleen bij de juiste locatie en één keer', (vak) => {
  let d: Dag = { ...beginDag(), vak };
  for (let i = 0; i < 3; i++) {
    expect(oefen(d, vak, '')).toBe(d);
    d = oefen(d, vak, paden[vak][i]![1]);
  }
  expect(d.ervaring[vak]).toBe(3);
  expect(oefen(d, vak, '')).toBe(d);
  const af = oefen(d, vak, paden[vak][3][1]);
  expect(af.ervaring[vak]).toBe(4);
  expect(af.cent).toBe(d.cent + 10000);
  expect(oefen(af, vak, paden[vak][3][1])).toBe(af);
});
test('een klus heeft risico, kosten en een herstelperiode', () => {
  const d: Dag = { ...beginDag(), vak: 'Crimineel' };
  const eerste = waag(d, 'Diefstal', 0.99);
  expect(eerste.cent).toBe(5800);
  expect(eerste.misdaden).toBe(1);
  const tweede = waag(eerste, 'Inbraak', 0);
  expect(tweede.gepakt).toBe(1);
  expect(tweede.cent).toBe(2300);
  expect(waag(tweede, 'Overval', 0.99)).toBe(tweede);
});
