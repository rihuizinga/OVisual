import { useCallback } from 'react';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from './ovService';
import type { Weer } from './types';

/** Actueel weer bij een station, elke tien minuten ververst; null als het onbekend is. */
export function useWeer(station: string): Weer | null {
  const haal = useCallback((signal: AbortSignal) => ovService.weer(station, signal), [station]);
  return useOphalen(haal, 10 * 60 * 1000).data;
}
