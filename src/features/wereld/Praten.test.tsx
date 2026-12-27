import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { Praatstand } from '@/lib/3d/reizigers';
import { Praten } from './Praten';
import { zetWolk } from './zetWolk';

afterEach(cleanup);

const STAND: Praatstand = { naam: 'Reiziger', jij: null, bellen: ['Hallo!', 'Mooi weer.'], keuzes: ['Zeker.', 'Vind je?'] };
const maakPraat = () => ({ antwoord: vi.fn(), stop: vi.fn() });

test('je antwoordt met een knop of een cijfer, en Escape zegt gedag', () => {
  const praat = maakPraat();
  render(<Praten stand={STAND} praat={praat} terug={() => null} />);
  const vak = screen.getByRole('group', { name: 'Reiziger' });
  expect(document.activeElement).toBe(vak);
  expect(screen.getByRole('status').textContent).toContain('Mooi weer.');
  fireEvent.click(screen.getByRole('button', { name: 'Zeker.' }));
  expect(praat.antwoord).toHaveBeenLastCalledWith(0);
  fireEvent.keyDown(vak, { key: '2' });
  expect(praat.antwoord).toHaveBeenLastCalledWith(1);
  fireEvent.keyDown(vak, { key: '3' });
  expect(praat.antwoord).toHaveBeenCalledTimes(2);
  fireEvent.keyDown(vak, { key: 'Escape' });
  expect(praat.stop).toHaveBeenCalledOnce();
});

test('na het laatste antwoord blijft de tekst staan tot jij gedag zegt', () => {
  const praat = maakPraat();
  const terug = document.createElement('button');
  document.body.append(terug);
  const { unmount } = render(<Praten stand={{ ...STAND, jij: 'Zeker.', keuzes: [] }} praat={praat} terug={() => terug} />);
  expect(within(screen.getByRole('group')).getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Dag!']);
  unmount();
  expect(document.activeElement).toBe(terug);
  terug.remove();
});

test('een schermlezer hoort alleen wat iemand tegen jou zegt', () => {
  const ruimte = document.createElement('div');
  const vak = document.createElement('p');
  ruimte.append(vak);
  zetWolk(vak, { tekst: 'Heb jij de kat?', voorJou: false, x: 0.5, y: 0.5 });
  expect([vak.textContent, vak.getAttribute('aria-live')]).toEqual(['Heb jij de kat?', 'off']);
  zetWolk(vak, { tekst: 'Kijk uit!', voorJou: true, x: 0.5, y: 0.3, buitenBeeld: true });
  expect([vak.getAttribute('aria-live'), vak.hasAttribute('data-buiten')]).toEqual(['polite', true]);
  // Tegen jou gezegd, maar daar staan al knoppen: dan komt de zin eronder.
  const knoppen = vak.parentElement!.appendChild(document.createElement('div'));
  knoppen.toggleAttribute('data-kaart', true);
  knoppen.getBoundingClientRect = () => ({ top: 60, bottom: 200 }) as DOMRect;
  zetWolk(vak, { tekst: 'Mag ik je pas zien?', voorJou: true, x: 0.5, y: 0.1 });
  expect(vak.style.getPropertyValue('translate')).toMatch(/ 212px$/);
  zetWolk(vak, null);
  expect(vak.textContent).toBe('');
});

test('spreekt de omroeper, dan staat een tekstballon onder die tekst', () => {
  const ruimte = document.createElement('div');
  ruimte.innerHTML = '<div data-berichten><p></p></div><p></p>';
  const strook = ruimte.firstElementChild!;
  Object.defineProperty(strook, 'offsetTop', { value: 104 });
  for (const el of [strook, strook.firstElementChild!]) Object.defineProperty(el, 'offsetHeight', { value: 120 });
  const ballon = ruimte.lastElementChild as HTMLElement;
  zetWolk(ballon, { tekst: 'Mag ik je kaartje zien?', voorJou: true, x: 0.5, y: 0.1 });
  expect(parseFloat(ballon.style.getPropertyValue('translate').split(' ')[1]!)).toBeGreaterThanOrEqual(224);
});
