import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { STARTPLEKKEN } from '@/lib/3d/wereld/waar/startplekken';
import { zoekkaart, type Zoekplek } from '@/services/omgeving/zoekkaart';
import { plaatsService } from '@/services/plaats/plaatsService';
import { kiesPassend, STARTPUNTEN, VASTE_PUNTEN, zoekpunt } from './kaart/punten';
import { VliegenScherm } from './VliegenScherm';

const PLEKKEN: Zoekplek[] = [
  { soort: 'winkel', naam: 'Gamma', adres: 'Leeuwenstein 35', plek: { lat: 51.999678, lng: 4.360803 } },
  { soort: 'pakket', naam: 'PostNL pakketpunt', adres: 'Westvest 1', plek: { lat: 52.00944, lng: 4.356162 } },
  { soort: 'pakket', naam: 'DHL pakketpunt', adres: 'Brabantse Turfmarkt 2', plek: { lat: 52.0094, lng: 4.3602 } },
  { soort: 'container', naam: '', adres: '', plek: { lat: 52.0068, lng: 4.3567 } },
];

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(632);
  vi.spyOn(zoekkaart, 'plekken').mockResolvedValue(PLEKKEN);
  // Zonder bewegen staat de kaart in deze proef meteen goed.
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function open(hier: { lat: number; lng: number } | null = null, vliegt = false) {
  const [onBegin, onWijs] = [vi.fn(), vi.fn()];
  await act(async () => void render(
    <VliegenScherm hier={hier && { plek: hier, hoek: 0, vliegt }} onTerug={vi.fn()} onBegin={onBegin} onWijs={onWijs} />,
  ));
  return { onBegin, onWijs, kaart: within(screen.getByRole('list', { name: 'Plekken op de kaart' })) };
}
const zoek = (tekst: string) => fireEvent.change(screen.getByRole('searchbox'), { target: { value: tekst } });
const kaartje = () => within(screen.getByRole('region', { name: 'Gekozen plek' }));
const vondsten = () => within(screen.getByRole('list', { name: 'Gevonden plekken' }));

test('op de kaart staat alleen Delft', async () => {
  expect(STARTPUNTEN).toHaveLength(STARTPLEKKEN.filter(({ station }) => station.id === 'DT').length);
  await open();
  expect(screen.getByRole('heading', { name: 'Kaart van Delft' })).toBeTruthy();
  zoek('rotterdam');
  expect(screen.queryByRole('list', { name: 'Gevonden plekken' })).toBeNull();
});

test('knoppen op de kaart raken elkaar nooit, en wat je koos staat er altijd op', () => {
  const punten = [...STARTPUNTEN, ...PLEKKEN.map(zoekpunt)];
  const opBeeld = ({ lat, lng }: { lat: number; lng: number }) => ({ x: lng * 8000, y: -lat * 8000 * 1.6 });
  const gamma = punten.find(({ naam }) => naam === 'Gamma')!;
  for (const gekozen of [null, gamma]) {
    const passend = kiesPassend(punten, opBeeld, gekozen);
    if (gekozen) expect(passend[0]!.punt).toBe(gamma);
    const midden = passend.map(({ punt }) => opBeeld(punt.plek));
    for (const [i, a] of midden.entries()) for (const b of midden.slice(i + 1)) {
      expect(Math.abs(a.x - b.x) >= 44 || Math.abs(a.y - b.y) >= 44).toBe(true);
    }
  }
});

test('alles wat leuk is om te doen staat vanzelf op de kaart', async () => {
  const { kaart } = await open();
  expect(kaart.getAllByRole('button', { name: /Uitje$/ }).length).toBeGreaterThan(0);
  expect(VASTE_PUNTEN.filter(({ soort }) => soort === 'uitje')).toHaveLength(12);
  zoek('uitje');
  for (const naam of ['Rondvaart', 'Stadstour met gids', 'Piano spelen', 'Draaiorgel']) expect(vondsten().getByText(naam)).toBeTruthy();
});

test('je ziet waar je staat, en alleen na een tik op Pakketpunt zie je de pakketpunten', async () => {
  const { kaart } = await open({ lat: 52.0094, lng: 4.3575 });
  expect(kaart.getByText('Hier sta je')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Waar ben ik?' })).toBeTruthy();
  const knop = screen.getByRole('button', { name: 'Pakketpunt' });
  const punten = () => kaart.queryAllByRole('button', { name: /pakketpunt/i });
  expect(punten()).toHaveLength(0);
  fireEvent.click(knop);
  expect(knop.getAttribute('aria-pressed')).toBe('true');
  expect(punten()).toHaveLength(2);
  fireEvent.click(kaart.getByRole('button', { name: 'PostNL pakketpunt. Westvest 1' }));
  expect(kaartje().getByRole('heading', { name: 'PostNL pakketpunt' })).toBeTruthy();
  fireEvent.click(knop);
  expect(knop.getAttribute('aria-pressed')).toBe('false');
  expect(punten()).toHaveLength(0);
  expect(screen.queryByRole('region', { name: 'Gekozen plek' })).toBeNull();
  expect(kaart.queryByRole('button', { name: /container/ })).toBeNull();
});

test('TU Library staat op de kaart en de snelknop wijst naar de voet van de trap', async () => {
  const { kaart, onWijs } = await open({ lat: 52.00245, lng: 4.37453 });
  expect(kaart.getByRole('button', { name: /^TU Library/ })).toBeTruthy();
  for (const naam of ['bieb', 'bibliotheek', 'TU Library']) {
    zoek(naam);
    expect(vondsten().getByText('TU Library')).toBeTruthy();
  }
  fireEvent.click(screen.getByRole('button', { name: 'TU Library' }));
  fireEvent.click(kaartje().getByRole('button', { name: 'Wijs de weg' }));
  expect(onWijs).toHaveBeenCalledWith(expect.objectContaining({ naam: 'TU Library', plek: { lat: 52.002446, lng: 4.374528 } }));
});

test('ben je in een andere stad, dan staat er geen stip op de verkeerde plek', async () => {
  await open({ lat: 51.924, lng: 4.469 });
  expect(screen.queryByText('Hier sta je')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Waar ben ik?' })).toBeNull();
});

test('zoek Gamma, kies hem, en laat je de weg wijzen', async () => {
  const { onWijs, onBegin } = await open();
  zoek('gamma');
  expect(screen.getByRole('status').textContent).toBe('1 plek gevonden');
  fireEvent.click(vondsten().getByRole('button', { name: /^Gamma 850 m · Winkel, Leeuwenstein 35/ }));
  expect(document.activeElement).toBe(kaartje().getByRole('heading', { name: 'Gamma' }));
  expect(kaartje().queryByRole('button', { name: 'Begin hier' })).toBeNull();
  fireEvent.click(kaartje().getByRole('button', { name: 'Wijs de weg' }));
  expect(onWijs).toHaveBeenCalledWith(expect.objectContaining({ naam: 'Gamma', plek: PLEKKEN[0]!.plek }));
  expect(onBegin).not.toHaveBeenCalled();
});

test('met één tik zie je de dichtstbijzijnde container; nog een tik en de lijst is weg', async () => {
  await open();
  const knop = screen.getByRole('button', { name: 'Container' });
  fireEvent.click(knop);
  expect(knop.getAttribute('aria-pressed')).toBe('true');
  expect(vondsten().getByRole('button', { name: /^Afvalcontainer 20 m/ })).toBeTruthy();
  fireEvent.click(knop);
  expect(screen.queryByRole('list', { name: 'Gevonden plekken' })).toBeNull();
});

test('bij een bekend gebouw kun je ook meteen beginnen', async () => {
  const { onBegin, kaart } = await open();
  fireEvent.click(kaart.getByRole('button', { name: 'Station Delft. Station' }));
  fireEvent.click(kaartje().getByRole('button', { name: 'Begin hier' }));
  expect(onBegin).toHaveBeenCalledWith(STARTPLEKKEN.find(({ id }) => id === 'DT'));
});

test('sluit je het kaartje, dan sta je met het toetsenbord weer op dat punt', async () => {
  const { kaart } = await open();
  fireEvent.click(kaart.getByRole('button', { name: 'Station Delft. Station' }));
  fireEvent.keyDown(kaartje().getByRole('heading'), { key: 'Escape' });
  expect(screen.queryByRole('region', { name: 'Gekozen plek' })).toBeNull();
  expect(document.activeElement).toBe(kaart.getByRole('button', { name: 'Station Delft. Station' }));
});

test('een adres in Delft vind je met de knop Zoek', async () => {
  const zoeken = vi.spyOn(plaatsService, 'zoek').mockResolvedValue([{ naam: 'Oude Delft 1, Delft', plek: { lat: 52.0075, lng: 4.3585 } }]);
  const { onWijs } = await open();
  zoek('oude delft 1');
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Zoek' })));
  expect(zoeken).toHaveBeenCalledWith('oude delft 1', { gemeente: 'Delft' });
  fireEvent.click(vondsten().getByRole('button', { name: /^Oude Delft 1/ }));
  fireEvent.click(kaartje().getByRole('button', { name: 'Wijs de weg' }));
  expect(onWijs).toHaveBeenCalledTimes(1);
});

test('laden de winkels niet, dan staat dat er en werkt de kaart gewoon', async () => {
  vi.mocked(zoekkaart.plekken).mockRejectedValue(new Error('weg'));
  const { kaart } = await open();
  expect(screen.getByText(/laden lukt nu niet/)).toBeTruthy();
  expect(kaart.getByRole('button', { name: 'Station Delft. Station' })).toBeTruthy();
});

test('via beroep of ziekenhuis kun je de Delftse werkplekken vinden', async () => {
  await open();
  for (const [vraag, naam] of [['ziekenhuis', 'Reinier de Graaf Gasthuis'], ['docent', 'Stanislascollege Westplantsoen'],
    ['keramist', 'Royal Delft Museum'], ['botanische tuin', 'TU Delft Hortus Botanicus']] as const) {
    zoek(vraag);
    expect(vondsten().getByText(naam)).toBeTruthy();
  }
});

test('Scholen toont beide vestigingen en wijst de weg naar de werkplaats', async () => {
  const { onWijs } = await open();
  fireEvent.click(screen.getByRole('button', { name: 'Scholen' }));
  expect(vondsten().getByText('Stanislascollege Westplantsoen')).toBeTruthy();
  fireEvent.click(vondsten().getByText('Stanislascollege Krakeelpolderweg'));
  fireEvent.click(kaartje().getByRole('button', { name: 'Wijs de weg' }));
  expect(onWijs).toHaveBeenCalledWith(expect.objectContaining({ plek: { lat: 52.00577, lng: 4.35003 } }));
});

test('tijdens het vliegen kiest een tik direct de landingsplek', async () => {
  const { kaart, onWijs } = await open({ lat: 52.00245, lng: 4.37453 }, true);
  fireEvent.click(kaart.getByRole('button', { name: /^TU Library/ }));
  expect(onWijs).toHaveBeenCalledWith(expect.objectContaining({ land: true, naam: 'TU Library' }));
});
