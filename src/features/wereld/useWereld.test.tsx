import { act, cleanup, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakWereld } from '@/lib/3d/wereld/spel/maakWereld';
import { useWereld, type Wereldinvoer } from './useWereld';

vi.mock('@/lib/3d/wereld/spel/maakWereld', () => ({ maakWereld: vi.fn() }));
vi.mock('./ophalen/wereldbron', () => ({ WERELDBRON: {} }));

const PLEK = { gegevens: { code: 'GVC', naam: 'Den Haag HS' }, stand: { x: 5 } };
const opruimen = vi.fn();
const wijsWeg = vi.fn();
const WEGDOEL = { id: 'gamma', naam: 'Gamma', plek: { lat: 52, lng: 4.36 } };

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(maakWereld).mockReset().mockImplementation(() => ({
    klaar: Promise.resolve(), plek: () => PLEK, opruimen, wijsWeg, wegdoel: () => WEGDOEL, zetWeer() {}, zetHaltevertrekken() {},
  }) as unknown as ReturnType<typeof maakWereld>);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const INVOER = {
  gegevens: { code: 'DT', naam: 'Delft' }, onStation: vi.fn(),
  begin: null, weer: null, kaart: null, spullen: null, vertrekken: null, haltevertrekken: null,
} as unknown as Wereldinvoer;

beforeEach(() => void (INVOER.briefje = { plek: null }));

function Proef() {
  const [houder, ring, plekken] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const { stand } = useWereld({ houder, ring, plekken, wolk: useRef(null) }, INVOER);
  return <><div ref={houder} /><output>{stand}</output></>;
}
const stand = () => screen.getByRole('status').textContent;
const wacht = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const valUit = () => act(async () => void document.querySelector('canvas')!.dispatchEvent(new Event('webglcontextlost')));

test('valt het beeld weg, dan komt de wereld vanzelf terug op dezelfde plek en hetzelfde station', async () => {
  render(<Proef />);
  await wacht(100);
  expect(stand()).toBe('klaar');
  const eerste = document.querySelector('canvas');
  opruimen.mockClear();
  await valUit();
  // Eerst is het oude weg, dan pas komt het nieuwe.
  expect(opruimen).toHaveBeenCalledTimes(1);
  expect(maakWereld).toHaveBeenCalledTimes(1);
  expect(stand()).toBe('terug');
  await wacht(1000);
  expect(stand()).toBe('klaar');
  expect(document.querySelectorAll('canvas')).toHaveLength(1);
  expect(document.querySelector('canvas')).not.toBe(eerste);
  expect(vi.mocked(maakWereld).mock.calls[1]![3]!.terug).toBe(PLEK);
  expect(INVOER.onStation).toHaveBeenLastCalledWith(PLEK.gegevens);
  // De pijlen naar je doel liggen er ook weer.
  expect(wijsWeg).toHaveBeenLastCalledWith(WEGDOEL);
});

test('ging je zelf even weg, dan begin je weer waar je was, zonder te doen alsof er iets uitviel', async () => {
  const { unmount } = render(<Proef />);
  await wacht(100);
  unmount();
  render(<Proef />);
  expect(stand()).toBe('laden');
  await wacht(100);
  expect(stand()).toBe('klaar');
  expect(vi.mocked(maakWereld).mock.calls[1]![3]!.terug).toEqual({ ...PLEK, zelfWeg: true });
  expect(INVOER.onStation).toHaveBeenLastCalledWith(PLEK.gegevens);
  // De pijlen naar je doel liggen er ook weer.
  expect(wijsWeg).toHaveBeenLastCalledWith(WEGDOEL);
});

test('valt het beeld steeds weg, dan stopt het vanzelf opbouwen', async () => {
  render(<Proef />);
  await wacht(100);
  for (let keer = 0; keer < 4; keer++) {
    await valUit();
    await wacht(1000);
  }
  expect(maakWereld).toHaveBeenCalledTimes(4);
  expect(stand()).toBe('weg');
});

test('valt het beeld weg tijdens het laden, dan ga je daarna nog steeds naar dezelfde plek', async () => {
  const begin = { id: 'DT:Markt' };
  INVOER.briefje = { plek: { ...PLEK, zelfWeg: true } as unknown as Wereldinvoer['briefje']['plek'] };
  INVOER.begin = begin;
  vi.mocked(maakWereld).mockImplementationOnce(() => ({
    klaar: new Promise(() => {}), plek: () => null, opruimen, wijsWeg, wegdoel: () => WEGDOEL, zetWeer() {}, zetHaltevertrekken() {},
  }) as unknown as ReturnType<typeof maakWereld>);
  render(<Proef />);
  await wacht(100);
  expect(stand()).toBe('laden');
  await valUit();
  await wacht(1000);
  expect(stand()).toBe('klaar');
  expect(vi.mocked(maakWereld).mock.calls[1]![3]).toEqual({ terug: { ...PLEK, zelfWeg: true }, begin });
  INVOER.begin = null;
});
