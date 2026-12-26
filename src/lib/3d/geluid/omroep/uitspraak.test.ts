import { expect, test } from 'vitest';
import { getal, kloktijd, minuten, opsomming, spoorwoord, stationsnaam, stationUitspraak } from './uitspraak';

test.each([
  [0, 'nul'], [1, 'één'], [14, 'veertien'], [20, 'twintig'], [21, 'eenentwintig'], [22, 'tweeëntwintig'], [33, 'drieëndertig'],
  [48, 'achtenveertig'], [80, 'tachtig'], [100, 'honderd'], [101, 'honderdeen'], [245, 'tweehonderdvijfenveertig'],
  [1000, '1000'], [2.5, '2.5'],
])('zegt %s als %s', (n, woord) => expect(getal(n)).toBe(woord));

test.each([
  ['15:00', 'drie uur'], ['15:01', 'één minuut over drie'], ['15:02', 'twee minuten over drie'], ['15:07', 'zeven over drie'],
  ['15:15', 'kwart over drie'], ['15:20', 'tien voor half vier'], ['15:29', 'één minuut voor half vier'], ['15:30', 'half vier'],
  ['15:31', 'één minuut over half vier'], ['15:40', 'tien over half vier'], ['15:45', 'kwart voor vier'], ['15:59', 'één minuut voor vier'],
  ['00:00', 'twaalf uur'], ['00:05', 'vijf over twaalf'], ['00:30', 'half één'], ['23:45', 'kwart voor twaalf'],
  ['12:35', 'vijf over half één'], ['12:50', 'tien voor één'], ['13:00', 'één uur'], ['11:45', 'kwart voor twaalf'],
])('zegt %s als "%s"', (tijd, woord) => expect(kloktijd(tijd)).toBe(woord));

test('elke minuut van de dag heeft woorden zonder cijfers of gaten', () => {
  for (let m = 0; m < 1440; m++) {
    const tijd = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    expect(kloktijd(tijd)).toMatch(/^[a-zéëï ]+$/);
  }
});

test('één minuut is enkelvoud', () => {
  expect(minuten(1)).toBe('één minuut');
  expect(minuten(5)).toBe('vijf minuten');
});

test.each([
  ['5', 'spoor vijf'], ['5b', 'spoor vijf b'], ['11B', 'spoor elf b'], ['21', 'spoor eenentwintig'], ['4a-b', 'spoor vier a en b'],
  ['4ab', 'spoor vier a en b'], ['A', 'spoor A'],
])('zegt spoor %s als "%s"', (spoor, woord) => expect(spoorwoord(spoor)).toBe(woord));

test.each([
  ['Amsterdam C.', 'Amsterdam Centraal'], ['Utrecht C', 'Utrecht Centraal'], ['Den Haag HS', 'Den Haag Hollands Spoor'],
  ['Schiedam C.', 'Schiedam Centrum'], ['Heemstede-A.', 'Heemstede-Aerdenhout'],
  ['Den Haag Laan v NOI', 'Den Haag Laan van Nieuw Oost-Indië'], ['Amsterdam Bijlmer A.', 'Amsterdam Bijlmer ArenA'],
  ['Köln Hbf', 'Köln Hauptbahnhof'], ['Delft', 'Delft'], ['Amsterdam Centraal', 'Amsterdam Centraal'], ['Delft Campus', 'Delft Campus'],
  ['Hilversum Xyz.', 'Hilversum Xyz.'],
])('schrijft %s voluit als %s', (kort, lang) => expect(stationsnaam(kort)).toBe(lang));

test('helpt de stem met lastige namen', () => {
  expect(stationUitspraak("'s-Hertogenbosch")).toBe('Den Bosch');
  expect(stationUitspraak('’s-Hertogenbosch Oost')).toBe('Den Bosch Oost');
  expect(stationUitspraak('Driebergen-Zeist')).toBe('Driebergen-Zeist');
});

test('somt op met en', () => {
  expect(opsomming([])).toBe('');
  expect(opsomming(['a'])).toBe('a');
  expect(opsomming(['a', 'b'])).toBe('a en b');
  expect(opsomming(['a', 'b', 'c'])).toBe('a, b en c');
});
