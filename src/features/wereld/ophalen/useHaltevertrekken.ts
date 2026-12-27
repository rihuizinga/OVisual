import { useCallback } from 'react';
import { BUSSTATIONS } from '@/lib/3d/bus/halte/delft';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';

const VERVERS_MS = 45_000;

/** Bussen en trams bij een station. Alleen waar we het busstation kennen; anders vragen we niets op. */
export function useHaltevertrekken(station: string) {
  return useOphalen(
    useCallback(
      (signal: AbortSignal) => (station in BUSSTATIONS ? ovService.haltevertrekken(station, signal) : Promise.resolve([])), [station],
    ),
    VERVERS_MS,
  ).data;
}
