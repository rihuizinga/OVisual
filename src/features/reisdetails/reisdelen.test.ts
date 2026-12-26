import { expect, test } from 'vitest';
import { maakEtappe, maakStop } from '@/lib/testdata';
import { overstapinfo } from './detailLogica';
import { deelIn, looptijd } from './reisdelen';

const loop = (van: string, begin: string, naar: string, eind: string, meters = 253) =>
  maakEtappe(maakStop(van, begin), maakStop(naar, eind), { soort: 'lopen', naam: 'Lopen', ritnummer: null, meters });
const bus = maakEtappe(maakStop('Neude', '10:05'), maakStop('CS', '10:11'), { soort: 'bus', naam: 'Bus', ritnummer: null });
const trein = maakEtappe(maakStop('Utrecht', '10:18'), maakStop('Rotterdam', '10:55'));
const heen = loop('Thuis', '10:00', 'Neude', '10:05');
const over = loop('CS', '10:11', 'Utrecht', '10:17');
const slot = loop('Rotterdam', '10:55', 'Beurs', '11:00');

test('zet lopen bij de rit waar je heen loopt', () => {
  const reis = deelIn([heen, bus, over, trein, slot]);
  expect(reis.delen).toEqual([{ rit: bus, vorige: null, loop: heen }, { rit: trein, vorige: bus, loop: over }]);
  expect(reis.slot).toBe(slot);
});

test('telt looptijd mee bij de vraag of je de overstap haalt', () => {
  expect(overstapinfo(bus, trein, over)).toEqual({ minuten: 7, oordeel: 'krap' });
  expect(overstapinfo(bus, trein)).toEqual({ minuten: 7, oordeel: 'ruim' });
  expect(looptijd(over)).toBe('Loop 6 min (250 m)');
});
