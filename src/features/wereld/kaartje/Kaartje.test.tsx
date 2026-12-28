import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Kaartje } from './Kaartje';

let hoek = 0;
const wereld = { hier: () => ({ x: 0, z: 0, hoek, vliegt: false, midden: { lat: 52, lng: 4.36 }, erbij: null }) };
const zetBeweging = (weinig: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: weinig }));
const beeld = () => act(() => new Promise((klaar) => setTimeout(klaar, 50)));

beforeEach(() => {
  hoek = 0;
  // Tekenen kan niet in deze proef; dat bekijken we in de browser.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function toon(onOpen = vi.fn()) {
  render(<Kaartje wereld={wereld} grond={null} houder={document.body} onOpen={onOpen} />);
  const knop = screen.getByRole('button', { name: 'Open de kaart' });
  return { knop, onOpen, stand: (naam: string) => parseFloat(knop.style.getPropertyValue(naam)) };
}

test('kijk je naar het oosten, dan staat het noorden links en kijk je op het kaartje omhoog', async () => {
  zetBeweging(false);
  const { stand } = await toon();
  expect(stand('--noord')).toBeCloseTo(0);
  hoek = Math.PI / 2;
  await beeld();
  expect(stand('--noord')).toBeCloseTo(-Math.PI / 2);
  expect(stand('--blik')).toBe(0);
});

test('wil je weinig beweging, dan blijft het noorden boven en draait alleen je kijkrichting', async () => {
  zetBeweging(true);
  const { stand } = await toon();
  hoek = Math.PI / 2;
  await beeld();
  expect(stand('--noord')).toBe(0);
  expect(stand('--blik')).toBeCloseTo(Math.PI / 2);
});

test('een tik opent de grote kaart', async () => {
  zetBeweging(false);
  const { knop, onOpen } = await toon();
  fireEvent.click(knop);
  expect(onOpen).toHaveBeenCalledTimes(1);
});
