import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakEtappe, maakStop } from '@/lib/testdata';
import { useVerseTijden } from './useVerseTijden';

const MINUUT = 60_000;
const etappe = maakEtappe(maakStop('Delft', '10:00'), maakStop('Den Haag HS', '10:10'));
/** Per minuut, zodat React tussendoor kan tekenen. */
async function verstrijk(minuten: number) {
  for (let i = 0; i < Math.max(1, minuten); i++) await act(() => vi.advanceTimersByTimeAsync(minuten ? MINUUT : 1));
}

beforeEach(() => void vi.useFakeTimers({ now: Date.parse(etappe.vertrek.verwacht) }));
afterEach(() => void vi.useRealTimers());

test('ververst elke twee minuten en stopt als de rit voorbij is', async () => {
  const haal = vi.fn().mockResolvedValue(etappe);
  const { result } = renderHook(() => useVerseTijden(etappe, haal));
  await verstrijk(0);
  expect(result.current).toBe(etappe);
  await verstrijk(9);
  expect(haal).toHaveBeenCalledTimes(5);
  await verstrijk(10);
  const totaal = haal.mock.calls.length;
  await verstrijk(60);
  expect(haal).toHaveBeenCalledTimes(totaal);
});

test('komt de trein later aan, dan blijft hij langer verversen; een mislukte vraag laat de tijden staan', async () => {
  const later = { ...etappe, aankomst: { ...etappe.aankomst, verwacht: new Date(Date.now() + 40 * MINUUT).toISOString() } };
  const haal = vi.fn().mockResolvedValueOnce(later).mockRejectedValue(new Error('geen bereik'));
  const { result } = renderHook(() => useVerseTijden(etappe, haal));
  await verstrijk(30);
  expect(haal.mock.calls.length).toBeGreaterThan(12);
  expect(result.current).toBe(later);
});
