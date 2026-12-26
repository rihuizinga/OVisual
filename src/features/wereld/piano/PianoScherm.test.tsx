import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { liedjesOp } from '@/lib/3d/piano/liedjes';
import type { Pianostand } from '@/lib/3d/piano/maakPiano';
import { PianoScherm } from './PianoScherm';

const STIL: Pianostand = { zit: true, lied: null, diep: [], volgende: null };
const volumes = { omroepen: 1, omgeving: 1, gesprekken: 1 };
const [UIT, AAN] = [{ stil: true, volumes }, { stil: false, volumes }];
const zetStil = vi.fn();
const maakKnop = (uit: boolean) => ({ volg: () => () => undefined, stand: () => (uit ? UIT : AAN), zetStil });
let klinkt: Set<number>;

function maakPiano() {
  return {
    druk: vi.fn((toets: number) => void klinkt.add(toets)), los: vi.fn((toets: number) => void klinkt.delete(toets)),
    losAlles: vi.fn(() => klinkt.clear()), staOp: vi.fn(), speel: vi.fn(), stopLied: vi.fn(), straks: () => [76],
    liedjes: () => liedjesOp(new Date('2026-12-26T12:00:00Z').getTime()),
  };
}
let piano: ReturnType<typeof maakPiano>;
const toon = (stand: Partial<Pianostand> = {}, geluidUit = false) => (
  <PianoScherm piano={piano} stand={{ ...STIL, ...stand }} geluid={maakKnop(geluidUit)} />
);

beforeEach(() => {
  localStorage.clear();
  klinkt = new Set();
  piano = maakPiano();
  vi.stubGlobal('innerWidth', 400);
  // Nagemaakte vingers bestaan voor jsdom niet echt.
  HTMLElement.prototype.setPointerCapture = () => {};
  HTMLElement.prototype.hasPointerCapture = () => false;
  // jsdom heeft geen maten: het toetsenbord is hier 400 bij 100, dus elke witte toets is 50 breed.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 100));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const vak = () => screen.getByRole('group', { name: /^Pianotoetsen/ });
const wijs = (soort: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel', pointerId: number, clientX: number, clientY = 90) =>
  fireEvent(vak(), Object.assign(new MouseEvent(soort.toLowerCase(), { bubbles: true, clientX, clientY }), { pointerId }));

test('meerdere vingers tegelijk, en glijden van toets naar toets', () => {
  render(toon());
  wijs('pointerDown', 1, 25);
  wijs('pointerDown', 2, 125);
  expect([...klinkt]).toEqual([60, 64]);
  // Zo doet een telefoon dat als wij de vinger overnemen van de losse toets.
  const over = Object.assign(new MouseEvent('lostpointercapture', { bubbles: true }), { pointerId: 1 });
  fireEvent(screen.getByRole('button', { name: 'C 4' }), over);
  expect([...klinkt]).toEqual([60, 64]);
  wijs('pointerMove', 1, 75);
  expect([...klinkt]).toEqual([64, 62]);
  wijs('pointerMove', 1, 100, 20);
  expect([...klinkt]).toEqual([64, 63]);
  wijs('pointerUp', 2, 125);
  wijs('pointerCancel', 1, 100);
  expect([...klinkt]).toEqual([]);
});

test('onderaan de toets klinkt harder dan bovenaan', () => {
  render(toon());
  wijs('pointerDown', 1, 25, 65);
  wijs('pointerDown', 2, 125, 98);
  const [[, zacht], [, hard]] = piano.druk.mock.calls as unknown as [[number, number], [number, number]];
  expect(hard).toBeGreaterThan(zacht);
});

test('letters spelen, ook samen; vasthouden slaat niet steeds opnieuw aan', () => {
  render(toon());
  const naarWereld = vi.fn();
  window.addEventListener('keydown', naarWereld);
  fireEvent.keyDown(document.body, { code: 'KeyA', key: 'a' });
  fireEvent.keyDown(document.body, { code: 'KeyA', key: 'a', repeat: true });
  fireEvent.keyDown(document.body, { code: 'KeyD', key: 'd' });
  expect(piano.druk).toHaveBeenCalledTimes(2);
  expect([...klinkt]).toEqual([60, 64]);
  fireEvent.keyUp(document.body, { code: 'KeyA', key: 'a' });
  expect([...klinkt]).toEqual([64]);
  expect(naarWereld).not.toHaveBeenCalled();
  window.removeEventListener('keydown', naarWereld);
});

test('geen toon blijft hangen: niet als je de app wegdrukt, van venster wisselt of het scherm sluit', () => {
  const { unmount } = render(toon());
  const houd = () => fireEvent.keyDown(document.body, { code: 'KeyA', key: 'a' });
  houd();
  fireEvent.blur(window);
  expect([...klinkt]).toEqual([]);
  houd();
  const weg = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  expect([...klinkt]).toEqual([]);
  weg.mockRestore();
  houd();
  unmount();
  expect([...klinkt]).toEqual([]);
});

test('Sta op en Escape stoppen altijd, ook met de liedjes open', () => {
  render(toon());
  fireEvent.click(screen.getByRole('button', { name: 'Sta op' }));
  fireEvent.click(screen.getByRole('button', { name: 'Liedjes' }));
  fireEvent.keyDown(document.activeElement!, { key: 'Escape', code: 'Escape' });
  expect(piano.staOp).toHaveBeenCalledTimes(2);
});

test('met pijltjes en Enter kun je spelen, en een schermlezer hoort welke toets het is', () => {
  vi.useFakeTimers();
  render(toon());
  const c = screen.getByRole('button', { name: 'C 4' });
  expect(document.activeElement).toBe(c);
  fireEvent.keyDown(c, { key: 'ArrowRight' });
  const cis = screen.getByRole('button', { name: 'C kruis 4' });
  expect(document.activeElement).toBe(cis);
  fireEvent.keyDown(cis, { key: 'Enter' });
  expect([...klinkt]).toEqual([61]);
  fireEvent.keyUp(cis, { key: 'Enter' });
  expect([...klinkt]).toEqual([]);
  fireEvent.click(cis, { detail: 0 });
  expect([...klinkt]).toEqual([61]);
  vi.advanceTimersByTime(1000);
  expect([...klinkt]).toEqual([]);
  vi.useRealTimers();
});

test('meespelen: de toets van nu is aangewezen, en het toetsenbord schuift ernaartoe', () => {
  const { rerender } = render(toon());
  fireEvent.click(screen.getByRole('button', { name: 'Liedjes' }));
  const knoppen = screen.getAllByRole('button', { name: 'Speel mee' });
  expect(screen.getByText('Stille nacht')).toBeTruthy();
  fireEvent.click(knoppen[1]!);
  expect(piano.speel).toHaveBeenCalledWith('vader-jacob', 'mee');
  rerender(toon({ lied: { id: 'elise', naam: 'Für Elise', hoe: 'mee', deel: 0 }, volgende: 76 }));
  expect(screen.getByRole('button', { name: 'E 5, nu deze' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Stop liedje' }));
  expect(piano.stopLied).toHaveBeenCalled();
});

test('namen kunnen uit, en je keuze blijft bewaard', () => {
  const { unmount } = render(toon());
  expect(screen.getByText('F♯')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Namen' }));
  expect(screen.queryByText('F♯')).toBeNull();
  unmount();
  render(toon({}, true));
  expect(screen.queryByText('F♯')).toBeNull();
  expect(screen.getByText(/Het geluid staat uit/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Geluid' }));
  expect(zetStil).toHaveBeenCalledWith(false);
});
