import { expect, test } from 'vitest';
import type { Punt } from '../../../../spoor/spoorpad';
import { maakLichtkaart } from './lichtkaart';
import { KOLOMMEN, PLANTEN, RONDE_TAFELS } from './meubels';

test('contactschaduw en licht volgen de kolommen, planten en studietafels in de hal', () => {
  const kaart = maakLichtkaart();
  const { data, width } = kaart.image;
  if (!data) throw new Error('De lichtkaart bevat geen pixels');
  const meet = ([u, v]: Punt, kanaal: number) => {
    const vak = (m: number) => Math.floor((m / 80 + 0.5) * width);
    return data[(vak(v) * width + vak(u)) * 4 + kanaal]!;
  };
  for (const p of KOLOMMEN) {
    expect(meet(p, 0)).toBeGreaterThan(180);
    expect(meet(p, 1)).toBeGreaterThan(245);
  }
  for (const p of RONDE_TAFELS) {
    expect(meet(p, 0)).toBeGreaterThan(150);
    expect(meet(p, 2)).toBeGreaterThan(215);
  }
  for (const p of PLANTEN) expect(meet(p, 0)).toBeGreaterThan(180);
  for (const kanaal of [0, 1, 2]) expect(meet([0, 0], kanaal)).toBe(0);
  kaart.dispose();
});
