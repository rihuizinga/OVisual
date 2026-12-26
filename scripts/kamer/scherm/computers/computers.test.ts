// @vitest-environment node
import { expect, test } from 'vitest';
import { COMPUTERS, computerSleutel, drukte } from '../../logica/drukte.ts';
import { keurComputer } from '../../logica/keuring.ts';
import { maakComputers } from './bron.ts';
import { bordPaneel } from '../panelen.ts';
import { computerPaneel } from './paneel.ts';
import type { Database } from '../live/meelezen.ts';
import { tekenComputers } from '../../tekening/computers/kast.ts';
import type { Computer, Stand } from '../../typen.ts';

const NU = Date.parse('2026-12-26T12:00:00.000Z');
const geleden = (minuten: number) => new Date(NU - minuten * 60_000).toISOString();
const meting = (delen: Partial<Computer> = {}): Computer => ({
  ...{
    tijd: geleden(1),
    kernen: 4,
    belasting: 26,
    rij: 6,
    uur: [
      [geleden(40), 3],
      [geleden(3), 20],
      [geleden(1), 26],
    ],
  },
  ...{ geheugen: { gebruikt: 4e9, totaal: 16e9 }, schijf: { gebruikt: 2e10, totaal: 2e11 }, soorten: [{ naam: 'controles', deel: 0.6 }] },
  ...delen,
});

test('hoe druk het is, volgt uit de meting; een oude meting zegt niets meer', () => {
  const soort = (delen: Partial<Computer>) => drukte(meting(delen), NU);
  expect([soort({ belasting: 1 }), soort({ belasting: 4 }), soort({})]).toEqual(['rustig', 'druk', 'overvol']);
  expect(soort({ belasting: 1, schijf: { gebruikt: 95, totaal: 100 } })).toBe('overvol');
  expect(soort({ belasting: 1, tijd: geleden(6) })).toBe('stil');
  expect(drukte(undefined, NU)).toBe('leeg');
});

test('de kast toont elke computer in woorden, niet alleen in kleur', () => {
  const kast = tekenComputers(new Map([['Samen', meting()]]), NU);
  expect(COMPUTERS.map((naam) => kast.includes(`data-computer="${naam}"`))).toEqual([true, true, true, true, true]);
  expect(kast.match(/>Geen info</g)).toHaveLength(4);
  expect(kast).toContain('>Overvol<');
});

test('het paneel legt de drukte uit zonder iets te schatten', () => {
  const vol = computerPaneel('Samen', meting(), ['Hugo · Huiskamer'], NU).inhoud;
  for (const zin of ['4 kernen', '26 programma’s', '6 controles wachten', '60%', '40%', '3,7 van 15 GB', 'Hugo'])
    expect(vol).toContain(zin);
  expect(vol.match(/d="M[^"]*M[^"]*L[^"]*"/)).not.toBeNull();
  expect(computerPaneel('Winkel', meting({ tijd: geleden(20) }), [], NU).inhoud).toContain('Niets gehoord sinds');
  expect(computerPaneel('Winkel', undefined, [], NU).inhoud).toContain('geen meting');
});

test('een computer die niet alles meet, telt mee en zegt eerlijk wat ontbreekt', () => {
  const { tijd, kernen, geheugen, schijf } = meting();
  const kaal = keurComputer({ tijd, kernen, geheugen, schijf, belasting: 1.3, soorten: [] }, NU)!;
  expect(drukte(kaal, NU)).toBe('rustig');
  const { inhoud } = computerPaneel('Station', kaal, [], NU);
  expect(inhoud.match(/Niet gemeten/g)).toHaveLength(2);
  expect(inhoud).not.toMatch(/vrij|aan de beurt/);
});

test('metingen van andere computers tellen alleen als ze kloppen', () => {
  expect(keurComputer(meting(), NU)).toBeDefined();
  const fout = [null, { ...meting(), kernen: 0 }, { ...meting(), soorten: [{ naam: '<b>', deel: 1 }] }, meting({ tijd: geleden(-60) })];
  for (const slecht of fout) expect(keurComputer(slecht, NU)).toBeUndefined();

  const luisteraars = new Map<string, (gegevens: unknown) => void>();
  const db = {
    doc: (pad: string) => ({
      onSnapshot: (nieuw: (opname: object) => void) => luisteraars.set(pad, (gegevens) => nieuw({ exists: true, data: () => gegevens })),
    }),
  } as unknown as Database;
  let keren = 0;
  const computers = maakComputers(() => keren++);
  computers.luister(db);
  expect([...luisteraars.keys()]).toEqual(COMPUTERS.slice(1).map((naam) => `kamer/${computerSleutel(naam)}`));
  const stuur = luisteraars.get('kamer/computer-winkel')!;
  stuur('onzin');
  stuur({ ...meting(), tijd: '2026-01-01T10:00:00.000Z' });
  stuur({ ...meting(), tijd: '2026-01-01T09:00:00.000Z' });
  expect(keren).toBe(1);
  expect(computers.lees({} as Stand).get('Winkel')?.tijd).toBe('2026-01-01T10:00:00.000Z');
});

test('het bord noemt werk dat nog wordt nagekeken, en alleen als dat er is', () => {
  const bord = (delen: Partial<Stand>) => bordPaneel({ taken: [], controle: null, ...delen } as unknown as Stand, [], [NU, NU]).inhoud;
  expect(bord({ nagekeken: [{ tijd: geleden(5), onderwerp: 'Trein: <b>toilet' }] })).toContain('Trein: &lt;b');
  expect(bord({ nagekeken: [] })).not.toContain('Wordt nagekeken');
});
