import { useCallback, useEffect, useState } from 'react';

export interface Ophaalstatus<T> {
  data: T | null;
  /** Wanneer `data` is opgehaald, in milliseconden. */
  moment: number | null;
  fout: boolean;
  bezig: boolean;
  vernieuw: () => void;
}

interface Uitkomst<T> {
  bron: unknown;
  data: T | null;
  moment: number | null;
  fout: boolean;
  ronde: number;
}

/**
 * Haalt data op en, met `ververs`, opnieuw om de zoveel milliseconden zolang de
 * pagina zichtbaar is. `haal` moet stabiel zijn (useCallback). Bij een mislukte
 * verversing blijft de vorige data staan.
 */
export function useOphalen<T>(haal: (signal: AbortSignal) => Promise<T>, ververs?: number): Ophaalstatus<T> {
  const [uitkomst, setUitkomst] = useState<Uitkomst<T> | null>(null);
  const [ronde, setRonde] = useState(0);
  const vernieuw = useCallback(() => setRonde((huidig) => huidig + 1), []);

  useEffect(() => {
    const afbreker = new AbortController();
    haal(afbreker.signal).then(
      (data) => !afbreker.signal.aborted && setUitkomst({ bron: haal, data, moment: Date.now(), fout: false, ronde }),
      () =>
        !afbreker.signal.aborted &&
        setUitkomst((vorige) => ({ ...(vorige?.bron === haal ? vorige : { bron: haal, data: null, moment: null }), fout: true, ronde })),
    );
    return () => afbreker.abort();
  }, [haal, ronde]);

  useVerversen(vernieuw, ververs, uitkomst?.bron === haal ? uitkomst.moment : null);

  const actueel = uitkomst?.bron === haal ? uitkomst : null;
  return {
    data: actueel?.data ?? null,
    moment: actueel?.moment ?? null,
    fout: actueel?.fout ?? false,
    bezig: actueel?.ronde !== ronde,
    vernieuw,
  };
}

/** Op de klok, en meteen als het internet terug is of je de telefoon weer pakt met oude gegevens. */
function useVerversen(vernieuw: () => void, ververs: number | undefined, moment: number | null) {
  useEffect(() => {
    if (!ververs) return;
    const klok = setInterval(() => {
      if (document.visibilityState === 'visible') vernieuw();
    }, ververs);
    return () => clearInterval(klok);
  }, [ververs, vernieuw]);

  useEffect(() => {
    if (!ververs) return;
    const kijk = () => {
      if (document.visibilityState === 'visible' && moment !== null && Date.now() - moment > ververs) vernieuw();
    };
    addEventListener('online', vernieuw);
    document.addEventListener('visibilitychange', kijk);
    return () => {
      removeEventListener('online', vernieuw);
      document.removeEventListener('visibilitychange', kijk);
    };
  }, [ververs, vernieuw, moment]);
}
