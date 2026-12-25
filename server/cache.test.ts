// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { metCache } from './cache.ts';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('deelt antwoorden tot ze verlopen', async () => {
  const haal = vi.fn(async (sleutel: string) => sleutel);
  const gecachet = metCache(haal, 1000);
  await Promise.all([gecachet('a'), gecachet('a'), gecachet('b')]);
  expect(haal).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(1001);
  await gecachet('a');
  expect(haal).toHaveBeenCalledTimes(3);
});

test('onthoudt fouten niet', async () => {
  const haal = vi.fn().mockRejectedValueOnce(new Error('stuk')).mockResolvedValue('goed');
  const gecachet = metCache<string>(haal, 1000);
  await expect(gecachet('a')).rejects.toThrow('stuk');
  await expect(gecachet('a')).resolves.toBe('goed');
});
