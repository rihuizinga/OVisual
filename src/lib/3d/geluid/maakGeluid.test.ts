import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakInstellingen } from './instellingen';
import { vanEenAnder, voetstapVan } from './bron/kort';
import { maakGeluid } from './maakGeluid';
import { maakNepAudio } from './nepAudio';
import type { Lussoort } from './typen';

const HIER = { x: 0, y: 0, z: 0 };
let geluid: ReturnType<typeof maakGeluid>;
let nep: ReturnType<typeof maakNepAudio>;
let nu = 0;
const maakContext = vi.fn(() => nep.ctx);
const spreker = { zeg: vi.fn(() => false), stop: vi.fn() };

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.clearAllMocks();
  nu = 0;
  nep = maakNepAudio();
  geluid = maakGeluid({ maakContext, spreker, klok: () => nu });
});
afterEach(() => {
  geluid.opruimen();
  vi.useRealTimers();
});

function speel(sec: number, plek = HIER, hoek = 0) {
  for (let t = 0; t < sec; t += 0.05) {
    nep.verder(0.05);
    nu += 50;
    geluid.ververs(0.05, plek, hoek);
  }
}
const tik = () => window.dispatchEvent(new Event('pointerup'));

test('stil tot de eerste tik', () => {
  speel(1);
  geluid.speel('liftbel', HIER);
  expect(maakContext).not.toHaveBeenCalled();
  tik();
  tik();
  expect(maakContext).toHaveBeenCalledOnce();
  expect(geluid.actief()).toBe(true);
});

test('stil zetten en de pagina verlaten zet de geluidskaart echt uit', () => {
  tik();
  geluid.instellingen.zetStil(true);
  vi.advanceTimersByTime(300);
  expect(nep.ctx.state).toBe('suspended');
  geluid.instellingen.zetStil(false);
  expect(nep.ctx.state).toBe('running');
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(300);
  expect(nep.ctx.state).toBe('suspended');
  vi.restoreAllMocks();
});

test('staat de klok van het geluid stil, dan maakt de volgende tik een nieuwe', () => {
  tik();
  speel(1);
  const [oud, nieuw] = [nep, maakNepAudio()];
  nep = nieuw;
  // De kaart zegt dat hij speelt, maar er komt niets meer uit.
  vi.advanceTimersByTime(1000);
  expect(oud.ctx.state).toBe('running');
  tik();
  expect(oud.ctx.state).toBe('closed');
  expect(maakContext).toHaveBeenCalledTimes(2);
  geluid.speel('liftbel', HIER);
  speel(1);
  expect(nieuw.bronnen.length).toBeGreaterThan(0);
});

test('loopt het geluid gewoon door, dan blijft het bij dezelfde, ook na een pauze', () => {
  tik();
  for (let i = 0; i < 5; i++) {
    vi.advanceTimersByTime(1000);
    nep.verder(1);
    tik();
  }
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(60_000);
  vi.restoreAllMocks();
  document.dispatchEvent(new Event('visibilitychange'));
  tik();
  expect(geluid.actief()).toBe(true);
  expect(nep.ctx.state).toBe('running');
});

test('op een iPhone in stilstand klinkt de wereld toch, tenzij je het geluid zelf uitzet', () => {
  const audioSession = { type: 'auto' };
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as Navigator, { audioSession }));
  tik();
  expect(audioSession.type).toBe('playback');
  geluid.instellingen.zetStil(true);
  expect(audioSession.type).toBe('auto');
  vi.unstubAllGlobals();
});

test('nooit meer dan zestien geluiden, hoe druk het ook is', () => {
  tik();
  const soorten: Lussoort[] = ['geroezemoes', 'roltrap', 'ventilatie', 'liftmotor', 'koffer'];
  for (let i = 0; i < 40; i++) geluid.voegToe({ soort: soorten[i % 5]!, plek: { x: i % 7, y: 0, z: i / 4 }, sterkte: 1 });
  for (let i = 0; i < 30; i++) geluid.speel('kaartpiep', { x: i / 10, y: 0, z: 0 });
  speel(3);
  for (let i = 0; i < 30; i++) geluid.speel('deurpiep', { x: i / 10, y: 0, z: 0 });
  expect(geluid.bezig()).toMatchObject({ lussen: 9, kort: 5 });
});

test('de deuren van de trein winnen het van alles wat er al klinkt', () => {
  tik();
  speel(3);
  for (let i = 0; i < 30; i++) geluid.speel('kaartpiep', { x: 0.5, y: 0, z: 0 });
  const al = nep.bronnen.length;
  geluid.speel('deurDicht', { x: 3, y: 0, z: 0 });
  expect(nep.bronnen).toHaveLength(al + 1);
});

test('weglopen laat een geluid los en ruimt het op', () => {
  tik();
  const weg = geluid.voegToe({ soort: 'roltrap', plek: HIER, sterkte: 1 });
  speel(1);
  expect(geluid.bezig().lussen).toBe(1);
  speel(1, { x: 500, y: 0, z: 0 });
  expect(geluid.bezig().lussen).toBe(0);
  expect(nep.bronnen.every(({ eind }) => eind < Infinity)).toBe(true);
  speel(1);
  expect(geluid.bezig().lussen).toBe(1);
  weg();
  speel(0.1);
  expect(geluid.bezig().lussen).toBe(0);
});

test('kapotte getallen bereiken de geluidskaart nooit', () => {
  tik();
  geluid.zetWeer({ regen: NaN, wind: Infinity, daglicht: NaN });
  geluid.zetSpeler({ snelheid: NaN, vloer: 'perron', koffer: true });
  geluid.voegToe({ soort: 'geroezemoes', plek: { x: NaN, y: 0, z: 0 }, sterkte: NaN });
  geluid.voegToe({ soort: 'koffer', plek: HIER, sterkte: () => NaN });
  geluid.voegTreinToe({ familie: 'sng', kop: () => HIER, staart: () => ({ x: NaN, y: 0, z: 0 }), snelheid: () => NaN });
  geluid.voegTreinToe({ familie: 'icm', kop: () => HIER, staart: () => ({ x: 9, y: 0, z: 0 }), snelheid: () => NaN });
  geluid.speel('poortje', { x: NaN, y: NaN, z: NaN });
  expect(() => speel(2, HIER, NaN)).not.toThrow();
  expect(() => speel(1, { x: NaN, y: NaN, z: NaN })).not.toThrow();
});

test('voetstappen volgen je tempo en stoppen als je vliegt', () => {
  tik();
  geluid.zetWeer({ regen: 0, wind: 0, daglicht: 0 });
  geluid.zetSpeler({ snelheid: 1.5, vloer: 'perron' });
  speel(5);
  const stappen = nep.bronnen.length;
  expect(stappen).toBeGreaterThanOrEqual(8);
  expect(stappen).toBeLessThanOrEqual(11);
  geluid.zetSpeler({ snelheid: 20, vloer: null });
  speel(2);
  expect(nep.bronnen).toHaveLength(stappen);
});

test('weet het beeld wanneer een voet neerkomt, dan klinkt daar één stap en anders geen', () => {
  tik();
  geluid.zetWeer({ regen: 0, wind: 0, daglicht: 0 });
  geluid.zetSpeler({ snelheid: 7, vloer: 'perron', landt: false });
  speel(2);
  expect(nep.bronnen).toHaveLength(0);
  geluid.zetSpeler({ snelheid: 7, vloer: 'perron', landt: true });
  geluid.ververs(0.05, HIER, 0);
  expect(nep.bronnen).toHaveLength(1);
});

test('een stap van iemand anders is zachter dan die van jezelf en ver weg stil', () => {
  tik();
  geluid.zetWeer({ regen: 0, wind: 0, daglicht: 0 });
  // Eerst alles laten uitrekenen.
  speel(2);
  const stap = (x: number) => geluid.voetstap({ vloer: 'perron', snelheid: 1.4, plek: { ...HIER, x: HIER.x + x } });
  stap(13);
  expect(nep.bronnen).toHaveLength(0);
  stap(2);
  speel(0.05);
  expect(nep.bronnen).toHaveLength(1);
  const eigen = voetstapVan('perron', 1.4);
  expect(vanEenAnder(eigen).volume).toBeLessThan(eigen.volume * 0.6);
  expect(vanEenAnder(eigen).belang).toBeLessThan(eigen.belang);
});

test('lasklappen komen op vaste meters, ook als het beeld hapert', () => {
  tik();
  let x = -40;
  geluid.voegTreinToe({ familie: 'slt', kop: () => ({ x, y: 0, z: 5 }), staart: () => ({ x: x - 100, y: 0, z: 5 }), snelheid: () => 20 });
  speel(0.5);
  const vanaf = nep.bronnen.length;
  for (let i = 0; i < 90; i++) {
    const sec = i % 3 ? 0.05 : 0.12;
    x += 20 * sec;
    nep.verder(sec);
    geluid.ververs(sec, HIER, 0);
  }
  const klappen = nep.bronnen.slice(vanaf).filter(({ naam, begin }) => naam === 'klank' && begin > 0).map(({ begin }) => begin);
  const meters = klappen.slice(1).map((begin, i) => Math.round((begin - klappen[i]!) * 20));
  expect(meters.length).toBeGreaterThan(3);
  expect(meters.every((afstand) => [17, 9, 21, 8, 31].some((las) => Math.abs(las - afstand) <= 1))).toBe(true);
});

test('omroep geeft tekst zonder geluid, en alleen waar je hem kunt horen', () => {
  const regels: (string | null)[] = [];
  geluid.bijOmroep((regel) => regels.push(regel?.tekst ?? null));
  geluid.instellingen.zetStil(true);
  const bericht = { plek: 'station' as const, onderwerp: 'a', tekst: 'Hallo', spraak: 'Hallo', belang: 1 };
  geluid.roepOm(bericht, { ...bericht, plek: 'trein', onderwerp: 'b', tekst: 'In de trein' });
  speel(12);
  expect(regels).toEqual(['Hallo', null]);
  expect(spreker.zeg).toHaveBeenCalledWith('Hallo', 0, expect.any(Function), 'station');
  geluid.zetRuimte('trein');
  geluid.roepOm({ ...bericht, tekst: 'Buiten' });
  speel(12);
  expect(regels).toHaveLength(2);
});

test('volumes blijven bewaard en kapotte opslag geeft de standaard', () => {
  const eerste = maakInstellingen();
  eerste.zetVolume('omgeving', 0.3);
  eerste.zetVolume('omroepen', 9);
  eerste.zetVolume('gesprekken', NaN);
  eerste.zetStil(true);
  expect(maakInstellingen().stand()).toEqual({ stil: true, volumes: { omgeving: 0.3, omroepen: 1, gesprekken: 0 } });
  for (const kapot of ['{kapot', 'null', '[]', '{"volumes":{"omgeving":"hard"}}']) {
    localStorage.setItem('ovisual.geluid', kapot);
    expect(maakInstellingen().stand()).toMatchObject({ stil: false, volumes: { omgeving: 0.8 } });
  }
});
