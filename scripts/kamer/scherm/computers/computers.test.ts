// @vitest-environment node
import { expect, test } from 'vitest';
import { computervakken, rolBij, sleutelUit } from '../../logica/computers.ts';
import { drukte } from '../../logica/drukte.ts';
import { maakIndeling } from '../../logica/indeling.ts';
import { keurComputer } from '../../logica/keuring.ts';
import { maakComputers } from './bron.ts';
import { bordPaneel } from '../panelen.ts';
import { computerPaneel } from './paneel.ts';
import type { Database } from '../live/meelezen.ts';
import { tekenComputers } from '../../tekening/computers/kast.ts';
import type { Computer, Stand } from '../../typen.ts';
import type { Drukte } from '../../logica/drukte.ts';
import type { Werkstand } from '../../logica/status.ts';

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

const eigen = (...rollen: string[]) => rollen.map((rol) => ({ rol, sinds: geleden(90), laatst: geleden(1) }));
const uitleg = (naam: string, computer: Computer | undefined, soort: Drukte, wie: string[] = []) =>
  computerPaneel({ naam, soort }, computer, wie, NU).inhoud;

test('de kast toont elke computer in woorden, niet alleen in kleur, ook van een rol die niemand kende', () => {
  const stand = { eigen: eigen('Winkel', 'Sterrenkijker') } as Stand;
  const vakken = computervakken(stand, new Map([['Samen', meting()]]), [], NU);
  expect(vakken).toEqual([
    { naam: 'Samen', soort: 'overvol' },
    { naam: 'Sterrenkijker', soort: 'leeg' },
    { naam: 'Winkel', soort: 'leeg' },
  ]);
  const kast = tekenComputers(vakken, maakIndeling('staand', [], 5, vakken.length).computers);
  for (const stuk of ['data-computer="Sterrenkijker"', '>Overvol<', '>Geen info<']) expect(kast).toContain(stuk);
  expect(rolBij(sleutelUit('computer-code')!, ['Code Keurmeester'])).toBe('Code Keurmeester');
  expect([sleutelUit('computer-<b>'), sleutelUit('nu'), sleutelUit('computer-')]).toEqual([undefined, undefined, undefined]);
});

test('ook twaalf computers passen op een telefoon, met even grote letters en zonder iets te bedekken', () => {
  for (const vorm of ['staand', 'liggend'] as const) {
    const [een, veel] = [5, 12].map((aantal) => maakIndeling(vorm, ['Geluid'], 10, aantal));
    const { kolommen, rijen, vak } = veel!.computers;
    expect(kolommen * rijen).toBeGreaterThanOrEqual(12);
    expect(vak).toBeGreaterThanOrEqual(een!.computers.vak);
    const boven = (plek: typeof een) => plek!.computers.y - plek!.computers.rijen * 222;
    expect(boven(veel)).toBe(boven(een));
    expect(veel!.computers.y).toBeLessThan(veel!.hoogte);
    if (vorm === 'staand') expect(veel!.bureaus.Geluid!.y - veel!.computers.y).toBe(een!.bureaus.Geluid!.y - een!.computers.y);
  }
});

test('een computer die uit is, staat achteraan als Uit en verdwijnt later', () => {
  const stand = { eigen: eigen('Art', 'Trein', 'Winkel') } as Stand;
  const standen = [{ rol: 'Art', taak: { omschrijving: 'x' }, bord: 'Klaar' }] as unknown as Werkstand[];
  const kijk = (minuten: number, delen: Partial<Computer> = {}) =>
    Object.fromEntries(
      computervakken(
        stand,
        new Map(['Art', 'Trein', 'Winkel'].map((rol) => [rol, meting({ belasting: 1, tijd: geleden(minuten), ...delen })])),
        standen,
        NU,
      ).map(({ naam, soort }) => [naam, soort]),
    );
  expect(kijk(10)).toMatchObject({ Art: 'rustig', Trein: 'rustig' });
  expect(kijk(30)).toMatchObject({ Art: 'uit', Trein: 'stil' });
  expect(Object.keys(kijk(30)).at(-1)).toBe('Art');
  expect(kijk(1, { uit: true })).toMatchObject({ Trein: 'uit' });
  expect(kijk(150)).toMatchObject({ Trein: 'uit' });
  expect(kijk(13 * 60)).toEqual({ Samen: 'leeg' });
});

test('het paneel legt de drukte uit zonder iets te schatten', () => {
  const vol = uitleg('Samen', meting(), 'overvol', ['Hugo · Huiskamer']);
  for (const zin of ['4 kernen', '26 programma’s', '6 controles wachten', '60%', '40%', '3,7 van 15 GB', 'Hugo'])
    expect(vol).toContain(zin);
  expect(vol.match(/d="M[^"]*M[^"]*L[^"]*"/)).not.toBeNull();
  expect(uitleg('Winkel', meting({ tijd: geleden(30) }), 'stil')).toContain('Niets gehoord sinds');
  expect(uitleg('Winkel', undefined, 'leeg')).toContain('geen meting');
});

test('een computer die niet alles meet, telt mee en zegt eerlijk wat ontbreekt', () => {
  const { tijd, kernen, geheugen, schijf } = meting();
  const kaal = keurComputer({ tijd, kernen, geheugen, schijf, belasting: 1.3, soorten: [] }, NU)!;
  expect(drukte(kaal, NU)).toBe('rustig');
  const inhoud = uitleg('Station', kaal, 'rustig');
  expect(inhoud.match(/Niet gemeten/g)).toHaveLength(2);
  expect(inhoud).not.toMatch(/vrij|aan de beurt/);
});

test('metingen van andere computers tellen alleen als ze kloppen', () => {
  expect(keurComputer(meting(), NU)).toBeDefined();
  const fout = [null, { ...meting(), kernen: 0 }, { ...meting(), soorten: [{ naam: '<b>', deel: 1 }] }, meting({ tijd: geleden(-60) })];
  for (const slecht of fout) expect(keurComputer(slecht, NU)).toBeUndefined();

  let stuur: (opname: object) => void = () => undefined;
  const vraag: unknown[] = [];
  const db = {
    collection: (pad: string) => ({
      where: (...filter: unknown[]) => {
        vraag.push(pad, ...filter);
        return { onSnapshot: (nieuw: typeof stuur) => (stuur = nieuw) };
      },
    }),
  } as unknown as Database;
  const computers = maakComputers(() => undefined);
  computers.luister(db);
  expect(vraag).toEqual(['kamer', 'kernen', '>', 0]);
  const stand = { taken: [{ rol: 'Winkel' }], eigen: eigen('Trein') } as Stand;
  const wie = () => computers.metEigen(stand).eigen!.map(({ rol }) => rol);
  const doc = (id: string, gegevens: unknown) => ({ id, exists: true, data: () => gegevens });
  stuur({ docs: [doc('computer-winkel', meting()), doc('computer-raar', 'onzin'), doc('nu', meting())], metadata: { fromCache: true } });
  expect(wie()).toEqual(['Trein', 'Winkel']);
  stuur({ docs: [doc('computer-winkel', 'nu kapot'), doc('computer-weer', meting())] });
  expect(wie()).toEqual(['Trein', 'Winkel', 'Weer']);
  // De trein meet niet meer: die staat niet in de kast, maar het verslag kan nog wel van elders komen.
  const kast = computervakken(computers.metEigen(stand), computers.lees(stand), [], NU);
  expect(kast.map(({ naam }) => naam)).toEqual(['Samen', 'Weer', 'Winkel']);
  expect(computers.lees(stand).get('Winkel')?.tijd).toBe(geleden(1));
});

test('het bord noemt werk dat nog wordt nagekeken, en alleen als dat er is', () => {
  const bord = (delen: Partial<Stand>) => bordPaneel({ taken: [], controle: null, ...delen } as unknown as Stand, [], [NU, NU]).inhoud;
  expect(bord({ nagekeken: [{ tijd: geleden(5), onderwerp: 'Trein: <b>toilet' }] })).toContain('Trein: &lt;b');
  expect(bord({ nagekeken: [] })).not.toContain('Wordt nagekeken');
});
