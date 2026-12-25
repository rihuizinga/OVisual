import { useCallback, useEffect, useState } from 'react';

export interface Ophaalstatus<T> {
  data: T | null;
  fout: boolean;
  bezig: boolean;
  vernieuw: () => void;
}

/**
 * Haalt data op en, met `ververs`, opnieuw om de zoveel milliseconden zolang de
 * pagina zichtbaar is. `haal` moet stabiel zijn (useCallback). Bij een mislukte
 * verversing blijft de vorige data staan.
 */
export function useOphalen<T>(haal: (signal: AbortSignal) => Promise<T>, ververs?: number): Ophaalstatus<T> {
  const [uitkomst, setUitkomst] = useState<{ bron: unknown; data: T | null; fout: boolean; ronde: number } | null>(null);
  const [ronde, setRonde] = useState(0);
  const vernieuw = useCallback(() => setRonde((huidig) => huidig + 1), []);

  useEffect(() => {
    const afbreker = new AbortController();
    haal(afbreker.signal).then(
      (data) => !afbreker.signal.aborted && setUitkomst({ bron: haal, data, fout: false, ronde }),
      () =>
        !afbreker.signal.aborted &&
        setUitkomst((vorige) => ({ bron: haal, data: vorige?.bron === haal ? vorige.data : null, fout: true, ronde })),
    );
    return () => afbreker.abort();
  }, [haal, ronde]);

  useEffect(() => {
    if (!ververs) return;
    const klok = setInterval(() => {
      if (document.visibilityState === 'visible') vernieuw();
    }, ververs);
    return () => clearInterval(klok);
  }, [ververs, vernieuw]);

  const actueel = uitkomst?.bron === haal ? uitkomst : null;
  return {
    data: actueel?.data ?? null,
    fout: actueel?.fout ?? false,
    bezig: actueel?.ronde !== ronde,
    vernieuw,
  };
}
