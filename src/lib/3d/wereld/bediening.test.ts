import { afterEach, expect, test, vi } from 'vitest';
import { DUIM_PX, maakBediening, stuurVan } from './bediening';
import { stuurVanToetsen } from './toetsen';

function opzet() {
  const canvas = document.createElement('canvas');
  canvas.setPointerCapture = () => undefined;
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 800 }) as DOMRect;
  const bij = { bijStuur: vi.fn(), bijKijk: vi.fn(), bijZoom: vi.fn(), bijTik: vi.fn(), bijDuim: vi.fn(), bijAchter: vi.fn() };
  const { opruimen } = maakBediening(canvas, bij);
  const vinger = (naam: string, id: number, clientX: number, clientY: number, pointerType = 'touch') =>
    canvas.dispatchEvent(new PointerEvent(naam, { pointerId: id, clientX, clientY, pointerType }));
  return { ...bij, canvas, vinger, opruimen };
}

const RECHTDOOR = { opzij: 0, vooruit: 1, rennen: false };
const toets = (doel: EventTarget, soort: 'keydown' | 'keyup', key: string) =>
  doel.dispatchEvent(new KeyboardEvent(soort, { key, bubbles: true, cancelable: true }));

afterEach(() => document.body.replaceChildren());

test('ook na een klik op een knop loop je met de pijltjes, en bij het verlaten van het venster sta je stil', () => {
  const { bijStuur, opruimen } = opzet();
  const knop = document.body.appendChild(document.createElement('button'));
  knop.focus();
  toets(knop, 'keydown', 'ArrowUp');
  expect(bijStuur).toHaveBeenLastCalledWith(RECHTDOOR);
  window.dispatchEvent(new Event('blur'));
  expect(bijStuur).toHaveBeenLastCalledWith({ ...RECHTDOOR, vooruit: 0 });
  // Spatie en Enter blijven van de knop zelf.
  expect(toets(knop, 'keydown', ' ')).toBe(true);
  expect(toets(knop, 'keydown', 'Enter')).toBe(true);
  bijStuur.mockClear();
  opruimen();
  toets(knop, 'keydown', 'ArrowUp');
  expect(bijStuur).not.toHaveBeenCalled();
});

test('in een open venster, een lijst of een schuifje doen de pijltjes wat ze daar horen te doen', () => {
  const { bijStuur, opruimen } = opzet();
  document.body.innerHTML = '<select></select><input type="range"><input><dialog><button></button></dialog>';
  for (const doel of document.querySelectorAll('select, input')) toets(doel, 'keydown', 'ArrowUp');
  document.querySelector('dialog')!.setAttribute('open', '');
  toets(document.querySelector('dialog button')!, 'keydown', 'ArrowUp');
  expect(bijStuur).not.toHaveBeenCalled();
  opruimen();
});

test('duim omhoog loopt vooruit, ver doorduwen is rennen', () => {
  expect(stuurVan(0, -DUIM_PX)).toEqual({ opzij: 0, vooruit: 1, rennen: false });
  expect(stuurVan(0, -DUIM_PX * 2).rennen).toBe(true);
  expect(stuurVan(3, 3).vooruit).toBe(0);
});

test('schuin lopen met toetsen gaat niet harder', () => {
  const { opzij, vooruit } = stuurVanToetsen(new Set(['w', 'd']));
  expect(Math.hypot(opzij, vooruit)).toBeCloseTo(1);
});

test('onderin loopt je duim, bovenin kijk je rond', () => {
  const { vinger, bijStuur, bijKijk } = opzet();
  vinger('pointerdown', 1, 100, 700);
  vinger('pointermove', 1, 100, 640);
  expect(bijStuur).toHaveBeenLastCalledWith({ opzij: 0, vooruit: 1, rennen: false });
  expect(bijKijk).not.toHaveBeenCalled();
  vinger('pointerup', 1, 100, 640);
  expect(bijStuur).toHaveBeenLastCalledWith({ opzij: 0, vooruit: 0, rennen: false });
  vinger('pointerdown', 2, 100, 100);
  vinger('pointermove', 2, 150, 100);
  expect(bijKijk).toHaveBeenCalled();
});

test('knijpen zoomt en telt niet als tik', () => {
  const { vinger, bijZoom, bijTik } = opzet();
  vinger('pointerdown', 1, 100, 100);
  vinger('pointerdown', 2, 200, 100);
  vinger('pointermove', 2, 300, 100);
  expect(bijZoom.mock.lastCall![0]).toBeCloseTo(0.5);
  vinger('pointerup', 2, 300, 100);
  vinger('pointerup', 1, 100, 100);
  expect(bijTik).not.toHaveBeenCalled();
});

test('een korte tik geeft de plek op het scherm', () => {
  const { vinger, bijTik } = opzet();
  vinger('pointerdown', 1, 200, 400);
  vinger('pointerup', 1, 200, 400);
  expect(bijTik).toHaveBeenCalledWith(0, 0);
});
