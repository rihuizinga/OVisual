import { expect, test } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import { beperkingen, beschrijf, overstappen } from './reisLogica';

const reis = maakReis([
  maakEtappe(maakStop('Groningen', '09:18'), maakStop('Utrecht', '11:09', { verwacht: '2026-12-26T11:14:00.000Z' })),
  maakEtappe(maakStop('Utrecht', '11:39'), maakStop('Maastricht', '13:33')),
]);

test('rekent overstaptijd met de verwachte aankomst', () => {
  expect(overstappen(reis)).toEqual([{ halte: 'Utrecht', minuten: 25 }]);
});

test('beschrijft de reis in Nederlandse tijd', () => {
  expect(beschrijf(reis)).toBe('Vertrek 10:18, aankomst 14:33, 60 minuten, 1 keer overstappen');
});

test('meldt alleen beperkingen die gelden', () => {
  const opties = { vervoer: ['trein' as const], zonderTrappen: false, extraOverstaptijd: false };
  expect(beperkingen(opties)).toEqual([]);
  expect(beperkingen({ ...opties, vervoer: ['trein', 'bus'] })).toHaveLength(1);
});
