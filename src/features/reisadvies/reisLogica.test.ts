import { expect, test } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import type { Zoekvraag } from '@/services/ov/types';
import { andereDag, beperkingen, kanEerder, nogNietWeg, overstappen, vatVraagSamen, verdeel, verschuif } from './reisLogica';

const reis = maakReis([
  maakEtappe(maakStop('Groningen', '09:18'), maakStop('Utrecht', '11:09', { verwacht: '2026-12-26T11:14:00.000Z' })),
  maakEtappe(maakStop('Utrecht', '11:39'), maakStop('Maastricht', '13:33')),
]);

test('rekent overstaptijd met de verwachte aankomst', () => {
  expect(overstappen(reis)).toEqual([{ halte: 'Utrecht', minuten: 25 }]);
});

test('meldt alleen beperkingen die gelden', () => {
  const opties = { vervoer: ['trein' as const], zonderTrappen: false, extraOverstaptijd: false };
  expect(beperkingen(opties, true)).toEqual([]);
  expect(beperkingen({ ...opties, zonderTrappen: true }, false)).toHaveLength(1);
  expect(beperkingen({ ...opties, vervoer: ['trein', 'bus'], zonderTrappen: true }, true)).toHaveLength(2);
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

test('zet reizen die niet gaan apart, met de vaakst genoemde oorzaak', () => {
  const niet = (oorzaak: string | null) => ({ ...reis, haalbaar: false, oorzaak });
  expect(verdeel([niet(null), niet('Seinstoring'), reis, niet('Stroomstoring'), niet('Stroomstoring')]))
    .toMatchObject({ gaan: [reis], gaanNiet: { length: 4 }, oorzaak: 'Stroomstoring' });
  expect(verdeel([niet(null)]).oorzaak).toBeNull();
});

test('zoekt later na de laatste reis en eerder voor de eerste aankomst, in Nederlandse tijd', () => {
  const vraag = { datum: '2026-12-26', tijd: '10:00', moment: 'vertrek' } as Zoekvraag;
  const laat = maakReis([maakEtappe(maakStop('A', '22:59'), maakStop('B', '23:30'))]);
  expect(verschuif(vraag, [reis, laat], 'later')).toMatchObject({ datum: '2026-12-27', tijd: '00:00', moment: 'vertrek' });
  expect(verschuif(vraag, [reis, laat], 'eerder')).toMatchObject({ datum: '2026-12-26', tijd: '14:32', moment: 'aankomst' });
});

test('biedt eerder alleen aan als er nog iets eerder kan gaan', () => {
  const om = (tijd: string) => Date.parse(`2026-12-26T${tijd}:00Z`);
  expect(kanEerder([reis], om('08:00'))).toBe(true);
  expect(kanEerder([reis], om('09:00'))).toBe(false);
  expect(nogNietWeg([reis], om('09:19'))).toEqual([]);
});
