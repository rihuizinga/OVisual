import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { ovService } from '@/services/ov/ovService';
import { useStraat } from './useStraat';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('blijft vragen tot de straten er zijn, en stopt als je weggaat', async () => {
  vi.useFakeTimers();
  const grond = { wegdelen: [], terrein: [] };
  const vraag = vi.spyOn(ovService, 'grond').mockRejectedValueOnce(new Error('503')).mockRejectedValueOnce(new Error('503'))
    .mockResolvedValue(grond);
  const { result, unmount } = renderHook(() => useStraat('DT'));
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(result.current).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(result.current).toBe(grond);
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(vraag).toHaveBeenCalledTimes(3);
  unmount();
  vraag.mockRejectedValue(new Error('503'));
  const weg = renderHook(() => useStraat('ASD'));
  weg.unmount();
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(vraag).toHaveBeenCalledTimes(4);
});
