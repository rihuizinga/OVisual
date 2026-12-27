import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { STARTPLEKKEN } from '@/lib/3d/wereld/waar/startplekken';
import { plaatsService } from '@/services/plaats/plaatsService';
import { VliegenScherm } from './VliegenScherm';
import plaatsen from './kaart/plaatsen.json';
import { kiesPassend, PUNTEN, zoekPunten } from './kaart/punten';

vi.mock('./Vlucht', () => ({
  Vlucht: ({ begin, onKaart }: { begin: { lat: number }; onKaart: () => void }) =>
    <button type="button" onClick={onKaart}>Vlucht {begin.lat}</button>,
}));

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(632);
  // Zonder bewegen staat de kaart in deze proef meteen goed.
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function open() {
  const onBegin = vi.fn();
  render(<VliegenScherm onTerug={vi.fn()} onBegin={onBegin} />);
  return { onBegin, kaart: within(screen.getByRole('list', { name: 'Plekken op de kaart' })) };
}
const zoek = (tekst: string) => fireEvent.change(screen.getByRole('searchbox'), { target: { value: tekst } });
const kaartje = () => within(screen.getByRole('region', { name: 'Gekozen plek' }));

test('elk station en elke bekende plek is een punt, en elke plaats om te vliegen ook', () => {
  expect(PUNTEN.filter(({ start }) => start)).toHaveLength(STARTPLEKKEN.length);
  expect(PUNTEN.filter(({ soort }) => soort === 'vliegen')).toHaveLength(plaatsen.length);
  expect(new Set(PUNTEN.map(({ id }) => id)).size).toBe(PUNTEN.length);
});

test('knoppen op de kaart raken elkaar nooit, en wat je koos staat er altijd op', () => {
  const schaal = 200;
  const opBeeld = ({ lat, lng }: { lat: number; lng: number }) => ({ x: lng * schaal, y: -lat * schaal * 1.6 });
  const kerk = PUNTEN.find(({ naam }) => naam === 'Oude Kerk')!;
  for (const gekozen of [null, kerk]) {
    const passend = kiesPassend(PUNTEN, opBeeld, gekozen);
    expect(passend.length).toBeGreaterThan(10);
    expect(passend.some(({ punt }) => punt === kerk)).toBe(gekozen === kerk);
    const midden = passend.map(({ punt }) => opBeeld(punt.plek));
    for (const [i, a] of midden.entries()) for (const b of midden.slice(i + 1)) {
      expect(Math.abs(a.x - b.x) >= 44 || Math.abs(a.y - b.y) >= 44).toBe(true);
    }
  }
});

test('op de kaart van het hele land staan de grote steden, niet toevallig een klein station ernaast', () => {
  const { kaart } = open();
  for (const stad of ['Delft', 'Amsterdam Centraal', 'Groningen', 'Maastricht', 'Eindhoven Centraal']) {
    expect(kaart.getByRole('button', { name: `Station ${stad}. Station` })).toBeTruthy();
  }
});

test('tik een punt aan: je ziet wat het is, en met één knop begin je daar', () => {
  const { onBegin, kaart } = open();
  fireEvent.click(kaart.getByRole('button', { name: 'Station Delft. Station' }));
  const kop = kaartje().getByRole('heading', { name: 'Station Delft' });
  // Een schermlezer hoort meteen wat je koos.
  expect(document.activeElement).toBe(kop);
  expect(onBegin).not.toHaveBeenCalled();
  fireEvent.click(kaartje().getByRole('button', { name: 'Begin hier' }));
  expect(onBegin).toHaveBeenCalledWith(STARTPLEKKEN.find(({ id }) => id === 'DT'));
});

test('waar je nog niet kunt lopen, staat eerlijk dat je er alleen kunt vliegen', () => {
  const { onBegin, kaart } = open();
  fireEvent.click(kaart.getByRole('button', { name: /^Terschelling/ }));
  expect(kaartje().getByText('Hier kun je vliegen, nog niet lopen')).toBeTruthy();
  expect(kaartje().queryByRole('button', { name: 'Begin hier' })).toBeNull();
  fireEvent.click(kaartje().getByRole('button', { name: 'Vlieg hierheen' }));
  fireEvent.click(screen.getByRole('button', { name: /^Vlucht 53/ }));
  expect(screen.getByRole('list', { name: 'Plekken op de kaart' })).toBeTruthy();
  expect(onBegin).not.toHaveBeenCalled();
});

test('zoeken gaat op naam en op stad, met en zonder accenten', () => {
  expect(zoekPunten('  oude ke').map(({ naam }) => naam)).toEqual(['Oude Kerk']);
  expect(zoekPunten('delft').map(({ naam }) => naam)).toEqual(expect.arrayContaining(['Station Delft', 'Markt', 'Huis van Delft']));
  // Wat in de stad ligt gaat voor een station waar de naam toevallig middenin staat.
  const waar = (zo: string) => zoekPunten('delft').findIndex(({ naam }) => naam === zo);
  const [stadhuis, elders] = [waar('Stadhuis Delft'), waar('Station Krommenie-Assendelft')];
  expect(stadhuis).toBeGreaterThan(-1);
  expect(elders === -1 || elders > stadhuis).toBe(true);
  expect(zoekPunten('station delft')[0]!.naam).toBe('Station Delft');
  expect(zoekPunten('strijk')[0]!.naam).toBe('Het Strijkijzer');
  expect(zoekPunten('')).toEqual([]);
});

test('kies je iets uit de lijst, dan staat het op de kaart; met Escape is het kaartje weer weg', () => {
  const { kaart } = open();
  expect(kaart.queryByRole('button', { name: /^Prinsenhof/ })).toBeNull();
  zoek('prinsenhof');
  expect(screen.getByRole('status').textContent).toBe('1 plek gevonden');
  fireEvent.click(within(screen.getByRole('list', { name: 'Gevonden plekken' })).getByRole('button', { name: /^Prinsenhof/ }));
  expect(screen.queryByRole('list', { name: 'Gevonden plekken' })).toBeNull();
  expect(kaart.getByRole('button', { name: /^Prinsenhof/, pressed: true })).toBeTruthy();
  fireEvent.keyDown(kaartje().getByRole('heading'), { key: 'Escape' });
  expect(screen.queryByRole('region', { name: 'Gekozen plek' })).toBeNull();
});

test('sluit je het kaartje, dan sta je met het toetsenbord weer op dat punt', () => {
  const { kaart } = open();
  fireEvent.click(kaart.getByRole('button', { name: 'Station Delft. Station' }));
  fireEvent.keyDown(kaartje().getByRole('heading'), { key: 'Escape' });
  expect(document.activeElement).toBe(kaart.getByRole('button', { name: 'Station Delft. Station' }));
  // Viel het punt van de kaart, dan ga je naar een punt dat er wel staat.
  zoek('prins');
  fireEvent.click(within(screen.getByRole('list', { name: 'Gevonden plekken' })).getByRole('button', { name: /^Prinsenhof/ }));
  fireEvent.click(kaartje().getByRole('button', { name: 'Sluiten' }));
  expect(kaart.getAllByRole('button')).toContain(document.activeElement);
});

test('een adres vind je met de knop Zoek; daar kun je alleen vliegen', async () => {
  vi.spyOn(plaatsService, 'zoek').mockResolvedValue([{ naam: 'Dorpsstraat 1, Ons Dorp', plek: { lat: 52.5, lng: 5.5 } }]);
  open();
  zoek('dorpsstraat 1');
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Zoek' })));
  fireEvent.click(screen.getByRole('button', { name: /^Dorpsstraat 1/ }));
  expect(kaartje().getByRole('button', { name: 'Vlieg hierheen' })).toBeTruthy();
});

test('zonder slepen kom je bij een stad, en weer bij het hele land', () => {
  const { kaart } = open();
  const steden = within(screen.getByRole('list', { name: 'Ga op de kaart naar' }));
  fireEvent.click(steden.getByRole('button', { name: 'Delft' }));
  expect(kaart.getByRole('button', { name: /^Oude Kerk/ })).toBeTruthy();
  expect(kaart.queryByRole('button', { name: /^Terschelling/ })).toBeNull();
  fireEvent.click(steden.getByRole('button', { name: 'Heel Nederland' }));
  expect(kaart.getByRole('button', { name: /^Terschelling/ })).toBeTruthy();
});
