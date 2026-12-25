import { useCallback } from 'react';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from './ovService';
import type { Looproute } from './types';

export interface Overstap {
  station: string;
  van: string;
  naar: string;
  zonderTrappen: boolean;
}

/** Looproute tussen twee sporen; null als die niet betrouwbaar bekend is. */
export function useLooproute(overstap: Overstap | null): { route: Looproute | null; bezig: boolean } {
  const { station, van, naar, zonderTrappen } = overstap ?? {};
  const haal = useCallback(
    async (signal: AbortSignal) =>
      station && van && naar ? ovService.looproute(station, van, naar, zonderTrappen ?? false, signal) : null,
    [station, van, naar, zonderTrappen],
  );
  const { data, bezig } = useOphalen(haal);
  return { route: data ?? null, bezig };
}
