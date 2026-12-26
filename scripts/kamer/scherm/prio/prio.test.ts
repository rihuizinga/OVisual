// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest';
import { GEEN_KEUZE, type Keuze, keurKeuze, ordenen, prioSleutel, verplaats } from '../../logica/prio.ts';
import type { Priotaak } from '../../typen.ts';
import type { Database } from '../live/meelezen.ts';
import { maakPriolijst } from './lijst.ts';
import { maakOpslag } from './opslag.ts';
import { berekenPlek, binnenLijst, vaart } from './slepen.ts';

const taak = (id: string, stand: Priotaak['stand'] = 'open'): Priotaak => ({ id, tekst: `Taak ${id}`, stand });
const TAKEN = [taak('a', 'bezig'), taak('b'), taak('c'), taak('d', 'klaar')];
const TIJD = '2026-12-26T10:00:00.000Z';
const keuze = (delen: Partial<Keuze>): Keuze => ({ ...GEEN_KEUZE, gewijzigd: TIJD, ...delen });
const ids = (lijst: { id: string }[]) => lijst.map(({ id }) => id);

test('de volgorde van de eigenaar geldt; nieuw komt achteraan en verdwenen telt niet mee', () => {
  const { lijst, klaar } = ordenen({ taken: TAKEN }, keuze({ volgorde: ['weg', 'c', 'd', 'a'] }));
  expect(ids(lijst)).toEqual(['c', 'a', 'b']);
  expect(ids(klaar)).toEqual(['d']);
});

test('een wens staat in de lijst tot de agent hem overneemt, en komt nooit dubbel', () => {
  const gekozen = keuze({ volgorde: ['w', 'a'], wensen: [{ id: 'w', tekst: 'Zon', tijd: TIJD }] });
  expect(ordenen({ taken: TAKEN }, gekozen).lijst[0]).toMatchObject({ id: 'w', wens: true });
  const overgenomen = ordenen({ taken: [...TAKEN, taak('w', 'bezig')] }, gekozen).lijst;
  expect(overgenomen.filter(({ id }) => id === 'w')).toMatchObject([{ stand: 'bezig', wens: false }]);
});

test('verplaatsen blijft binnen de lijst', () => {
  expect(verplaats(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a']);
  expect(verplaats(['a', 'b', 'c'], 'c', -5)).toEqual(['c', 'a', 'b']);
  expect(prioSleutel('Clean Code')).toBe('clean-code');
});

test('kapotte keuzes uit de database worden geweigerd, kapotte wensen vallen weg', () => {
  expect(keurKeuze(null)).toBeUndefined();
  expect(keurKeuze({ volgorde: 'a', wensen: [], gewijzigd: TIJD })).toBeUndefined();
  const wensen = [{ id: 'w', tekst: 'x'.repeat(141), tijd: TIJD }, { id: 'v', tekst: 'Goed', tijd: TIJD }, 7];
  expect(keurKeuze({ volgorde: ['a', 3, 'a'], wensen, gewijzigd: TIJD })).toEqual({
    volgorde: ['a'],
    wensen: [wensen[1]],
    gewijzigd: TIJD,
  });
});

test('bij slepen gaan de andere regels opzij, ook als ze niet even hoog zijn', () => {
  const blokjes = [40, 80, 40].map((hoogte, i) => ({ boven: [0, 40, 120][i]!, hoogte }));
  expect(berekenPlek(blokjes, 0, 10)).toEqual({ naar: 0, opzij: [0, 0, 0], landing: 0 });
  expect(berekenPlek(blokjes, 0, 45)).toEqual({ naar: 1, opzij: [0, -40, 0], landing: 80 });
  expect(berekenPlek(blokjes, 2, -500)).toEqual({ naar: 0, opzij: [40, 40, 0], landing: -120 });
  expect([binnenLijst(blokjes, 1, 999), binnenLijst(blokjes, 1, -999)]).toEqual([40, -40]);
  expect(vaart(400, 0, 800)).toBe(0);
  expect(vaart(10, 0, 800)).toBeLessThan(0);
  expect(vaart(790, 0, 800)).toBeGreaterThan(0);
});

/** Een database op papier: `stuur` doet alsof er iets binnenkomt. */
function nepDatabase(set: (gegevens: object) => Promise<unknown>) {
  let nieuws: (opname: object) => void = () => undefined;
  const db = { doc: vi.fn(() => ({ set })), collection: () => ({ onSnapshot: (nieuw: typeof nieuws) => (nieuws = nieuw) }) };
  const stuur = (gegevens?: Keuze, fromCache = false) =>
    nieuws({ docs: gegevens ? [{ id: 'trein', exists: true, data: () => gegevens }] : [], metadata: { fromCache } });
  return { db: db as unknown as Database, doc: db.doc, stuur };
}

function hangOp(set: (gegevens: object) => Promise<unknown> = async () => undefined) {
  const nep = nepDatabase(vi.fn(set));
  const opslag = maakOpslag(() => lijst.teken());
  const lijst = maakPriolijst('trein', 'Tess', opslag);
  document.body.append(lijst.vak);
  lijst.zetTaken(TAKEN);
  const zoek = <T extends HTMLElement>(kiezer: string) => lijst.vak.querySelector<T>(kiezer)!;
  return {
    ...{ nep, opslag, zoek },
    volgorde: () => [...lijst.vak.querySelectorAll<HTMLElement>('ol > li')].map(({ dataset }) => dataset.id),
    greep: (id: string) => zoek<HTMLButtonElement>(`li[data-id="${id}"] .greep`),
    melding: () => zoek('.melding').textContent,
    zetTaken: lijst.zetTaken,
  };
}
const druk = (knop: HTMLElement, key: string) =>
  knop.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

beforeEach(() => document.body.replaceChildren());

test('met het toetsenbord verplaatsen: de volgorde, de aandacht en de gesproken plek kloppen', async () => {
  const { nep, opslag, volgorde, greep, melding, zoek } = hangOp();
  opslag.verbind(nep.db);
  nep.stuur();
  greep('a').focus();
  druk(greep('a'), 'ArrowDown');
  expect(volgorde()).toEqual(['b', 'a', 'c']);
  expect(document.activeElement).toBe(greep('a'));
  expect(zoek('[aria-live]').textContent).toBe('"Taak a" staat nu op plek 2 van 3.');
  await vi.waitFor(() => expect(melding()).toBe('Opgeslagen, Tess ziet dit bij de volgende stap.'));
  expect(nep.doc).toHaveBeenCalledWith('prio/trein');
});

test('zonder slepen: een tik op de greep toont knoppen die de regel verplaatsen', () => {
  const { nep, opslag, volgorde, greep, zoek } = hangOp();
  opslag.verbind(nep.db);
  nep.stuur();
  const stappen = zoek('li[data-id="c"] .stappen');
  expect(stappen.hidden).toBe(true);
  greep('c').click();
  expect([stappen.hidden, greep('c').getAttribute('aria-expanded')]).toEqual([false, 'true']);
  const [hoger, , eerst] = [...stappen.querySelectorAll('button')];
  hoger!.click();
  expect(volgorde()).toEqual(['a', 'c', 'b']);
  eerst!.click();
  expect(volgorde()).toEqual(['c', 'a', 'b']);
  expect([stappen.hidden, hoger!.getAttribute('aria-disabled')]).toEqual([false, 'true']);
});

test('mislukt opslaan is eerlijk, houdt de keuze vast en kan opnieuw', async () => {
  let stuk = true;
  const { nep, opslag, volgorde, greep, melding, zoek } = hangOp(async () => (stuk ? Promise.reject(new Error('weg')) : undefined));
  opslag.verbind(nep.db);
  nep.stuur();
  druk(greep('c'), 'ArrowUp');
  await vi.waitFor(() => expect(melding()).toContain('Niet opgeslagen, probeer opnieuw.'));
  nep.stuur(keuze({ volgorde: ['a', 'b', 'c'] }));
  expect(volgorde()).toEqual(['a', 'c', 'b']);
  stuk = false;
  zoek<HTMLButtonElement>('.melding button').click();
  await vi.waitFor(() => expect(melding()).toContain('Opgeslagen'));
});

test('er is per rol hoogstens één schrijfactie tegelijk, en de laatste keuze wint', async () => {
  const bezig: (() => void)[] = [];
  const geschreven: Keuze[] = [];
  const { nep, opslag, greep, melding } = hangOp((gegevens) => {
    geschreven.push(gegevens as Keuze);
    return new Promise<void>((klaar) => bezig.push(klaar));
  });
  opslag.verbind(nep.db);
  nep.stuur();
  druk(greep('a'), 'ArrowDown');
  druk(greep('a'), 'ArrowDown');
  druk(greep('b'), 'ArrowDown');
  expect(geschreven).toHaveLength(1);
  bezig[0]!();
  await vi.waitFor(() => expect(geschreven).toHaveLength(2));
  expect(geschreven[1]!.volgorde).toEqual(['c', 'b', 'a']);
  expect(melding()).toBe('Bezig met opslaan…');
  bezig[1]!();
  await vi.waitFor(() => expect(melding()).toContain('Opgeslagen'));
});

test('een wens toevoegen, weghalen en terugzetten', () => {
  const { nep, opslag, volgorde, zoek } = hangOp();
  opslag.verbind(nep.db);
  nep.stuur();
  zoek<HTMLInputElement>('input').value = '  <b>Meer</b>   zon ';
  zoek('form').dispatchEvent(new Event('submit', { cancelable: true }));
  expect(volgorde()).toHaveLength(4);
  expect(zoek('li:last-child .tekst').textContent).toBe('<b>Meer</b> zon');
  zoek<HTMLButtonElement>('li:last-child .weg').click();
  expect(volgorde()).toEqual(['a', 'b', 'c']);
  zoek<HTMLButtonElement>('.melding button').click();
  expect(volgorde()).toHaveLength(4);
});

test('overgenomen wensen tellen niet mee, en een volle lijst legt uit waarom je niets kunt toevoegen', async () => {
  const geschreven: Keuze[] = [];
  const { nep, opslag, greep, zoek, zetTaken } = hangOp(async (gegevens) => geschreven.push(gegevens as Keuze));
  const wensen = Array.from({ length: 40 }, (_, i) => ({ id: `w${i}`, tekst: `Wens ${i}`, tijd: TIJD }));
  opslag.verbind(nep.db);
  nep.stuur(keuze({ wensen }));
  expect(zoek('form').hidden).toBe(true);
  expect([...document.querySelectorAll<HTMLElement>('.leeg')].some((p) => !p.hidden && p.textContent!.includes('40 wensen'))).toBe(true);
  zetTaken([...TAKEN, taak('w0')]);
  expect(zoek('form').hidden).toBe(false);
  druk(greep('a'), 'ArrowDown');
  await vi.waitFor(() => expect(geschreven).toHaveLength(1));
  expect(geschreven[0]!.wensen).toHaveLength(39);
});

test('zonder verbinding of voor het eerste echte antwoord is de lijst alleen te lezen', () => {
  const { nep, opslag, volgorde, greep, zoek } = hangOp();
  opslag.verbind(nep.db);
  nep.stuur(keuze({ volgorde: ['c', 'b', 'a'] }), true);
  expect(volgorde()).toEqual(['c', 'b', 'a']);
  expect(greep('a').hidden).toBe(true);
  opslag.verbind(null);
  expect(zoek('.leeg').textContent).toContain('geen verbinding');
  expect(zoek('form').hidden).toBe(true);
});

test('klaar staat apart en is niet te verslepen; wat bezig is heeft een label', () => {
  const { zoek, volgorde } = hangOp();
  expect(volgorde()).not.toContain('d');
  expect(zoek('details').textContent).toBe('Klaar (1)Taak d');
  expect(zoek<HTMLDetailsElement>('details').open).toBe(false);
  expect(zoek('li[data-id="a"] .merk').textContent).toBe('Nu bezig');
});
