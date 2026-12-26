import { beforeEach, expect, test, vi } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import { ovService } from '@/services/ov/ovService';
import { haalVerseEtappe } from './verseEtappe';

vi.mock('@/services/ov/ovService', () => ({ ovService: { planReis: vi.fn() } }));
const plan = vi.mocked(ovService.planReis);

const rit = (nummer: string, vertrek: string) =>
  maakEtappe(maakStop('Delft', vertrek, { halteId: 'DT' }), maakStop('Den Haag HS', '10:20', { halteId: 'GV' }), { ritnummer: nummer });
const mijn = rit('2142', '10:10');

beforeEach(() => void plan.mockReset());

test('vindt dezelfde trein terug met zijn nieuwe tijden', async () => {
  const later = { ...mijn, vertrek: { ...mijn.vertrek, verwacht: '2026-12-26T10:14:00.000Z' } };
  plan.mockResolvedValue([maakReis([rit('3155', '10:05')]), maakReis([later])]);
  expect(await haalVerseEtappe(mijn)).toBe(later);
});

test('vraagt alleen de trein van deze rit, op de geplande tijd in Nederland', async () => {
  plan.mockResolvedValue([]);
  await haalVerseEtappe(mijn);
  expect(plan.mock.calls[0]![0]).toMatchObject({
    van: { id: 'DT' }, naar: { id: 'GV' }, via: null, datum: '2026-12-26', tijd: '11:10', moment: 'vertrek', opties: { vervoer: ['trein'] },
  });
});

test('een andere trein is geen antwoord', async () => {
  plan.mockResolvedValue([maakReis([rit('3155', '10:10')])]);
  expect(await haalVerseEtappe(mijn)).toBeNull();
});
