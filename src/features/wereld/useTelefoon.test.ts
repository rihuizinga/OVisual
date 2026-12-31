import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useTelefoon } from './useTelefoon';

const maak = () => ({ pauzeer: vi.fn(), gebruik: { pakTelefoon: vi.fn() } });
type Nep = ReturnType<typeof maak>;
interface Stand { w: Nep | null; k: boolean; a: boolean }
const toon = (w: Nep | null, k: boolean, a: boolean) =>
  renderHook((nu: Stand) => useTelefoon(nu.w, nu.k, nu.a), { initialProps: { w, k, a } });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test('je personage pakt de telefoon, dan staat de wereld stil, en daarna gaat hij verder', () => {
  const w = maak();
  const { rerender } = toon(w, true, true);
  expect(w.gebruik.pakTelefoon).toHaveBeenCalledOnce();
  expect(w.pauzeer).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(w.pauzeer.mock.calls).toEqual([[true]]);
  rerender({ w, k: true, a: false });
  expect(w.pauzeer.mock.calls).toEqual([[true], [false]]);
});

test('achter je telefoon laadt de wereld gewoon door; pas als hij klaar is, staat hij stil', () => {
  const w = maak();
  const { rerender } = toon(w, false, true);
  vi.runAllTimers();
  expect(w.pauzeer).not.toHaveBeenCalled();
  rerender({ w, k: true, a: true });
  vi.runAllTimers();
  expect(w.pauzeer).toHaveBeenLastCalledWith(true);
});

test('een wereld die al is opgeruimd, gaat niet meer verder', () => {
  const w = maak();
  const { rerender } = toon(w, true, true);
  vi.runAllTimers();
  rerender({ w: null, k: false, a: false });
  const nieuw = maak();
  rerender({ w: nieuw, k: true, a: false });
  expect(w.pauzeer.mock.calls).toEqual([[true]]);
  expect(nieuw.pauzeer).not.toHaveBeenCalled();
});

test('de kaart pauzeert meteen zonder telefoonanimatie en sluit zonder herstart', () => {
  const w = maak();
  const { rerender } = renderHook((open: boolean) => useTelefoon(w, true, false, open), { initialProps: true });
  expect(w.pauzeer.mock.calls).toEqual([[true]]);
  expect(w.gebruik.pakTelefoon).not.toHaveBeenCalled();
  rerender(false);
  expect(w.pauzeer.mock.calls).toEqual([[true], [false]]);
});
