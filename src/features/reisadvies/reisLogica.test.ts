import { expect, test } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import { andereDag, beperkingen, overstappen, vatVraagSamen } from './reisLogica';

const reis = maakReis([
  maakEtappe(maakStop('Groningen', '09:18'), maakStop('Utrecht', '11:09', { verwacht: '2026-12-26T11:14:00.000Z' })),
  maakEtappe(maakStop('Utrecht', '11:39'), maakStop('Maastricht', '13:33')),
]);

test('rekent overstaptijd met de verwachte aankomst', () => {
  expect(overstappen(reis)).toEqual([{ halte: 'Utrecht', minuten: 25 }]);
});

test('meldt alleen beperkingen die gelden', () => {
  const opties = { vervoer: ['trein' as const], zonderTrappen: false, extraOverstaptijd: false };
  expect(beperkingen(opties)).toEqual([]);
  expect(beperkingen({ ...opties, vervoer: ['trein', 'bus'], zonderTrappen: true })).toHaveLength(2);
});

test('noemt de dag boven de lijst als het niet vandaag is', () => {
  const nu = Date.parse('2026-12-26T10:00:00Z');
  const vraag = { via: null, datum: '2026-12-28', tijd: '08:00', moment: 'vertrek' as const };
  expect(vatVraagSamen(vraag, nu)).toBe('Ma 28 dec, vertrek 08:00');
  expect(vatVraagSamen({ ...vraag, datum: '2026-12-26' }, nu)).toBe('Vertrek 08:00');
});

test('noemt de dag bij een reis na middernacht', () => {
  const nu = Date.parse('2026-12-26T10:00:00Z');
  expect(andereDag(reis, '2026-12-26', nu)).toBeNull();
  expect(andereDag(maakReis([maakEtappe(maakStop('A', '23:20'), maakStop('B', '23:50'))]), '2026-12-26', nu)).toBe('Morgen');
});
