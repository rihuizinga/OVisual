import { useCallback, useState } from 'react';
import { useNu } from '@/lib/useNu';
import { useOphalen } from '@/lib/useOphalen';
import type { Etappe } from '@/services/ov/types';

/** Tijden veranderen niet zo snel, en elk verzoek telt mee voor het dagbudget bij NS. */
const VERVERS_MS = 2 * 60_000;
/** Zo lang na de aankomst kan er nog vertraging bij komen; daarna is de rit voorbij. */
const NAZIT_MS = 5 * 60_000;

export type HaalVers = (etappe: Etappe, signal: AbortSignal) => Promise<Etappe | null>;

/** De etappe met de tijden van nu, zolang je kijkt en de rit nog niet voorbij is. `haal` moet stabiel zijn. */
export function useVerseTijden(etappe: Etappe, haal: HaalVers): Etappe | null {
  const [vers, setVers] = useState<Etappe | null>(null);
  const voorbij = useNu(30_000) > Date.parse((vers ?? etappe).aankomst.verwacht) + NAZIT_MS;
  const haalNieuw = useCallback(async (signal: AbortSignal) => {
    const nieuw = await haal(etappe, signal);
    if (nieuw && !signal.aborted) setVers(nieuw);
  }, [etappe, haal]);
  useOphalen(haalNieuw, voorbij ? undefined : VERVERS_MS);
  return vers;
}
