import { useEffect, useState } from 'react';
import type { Grond } from '@/lib/wegen/grond';
import { ovService } from '@/services/ov/ovService';

const OPNIEUW_MS = 4000;

/**
 * De straten rond een station. Zonder straten kun je buiten bijna nergens lopen, en de server moet ze soms eerst
 * zelf nog ophalen. Daarom blijft dit het proberen tot ze er zijn; tot die tijd loop je over smalle paden.
 */
export function useStraat(station: string): Grond | null {
  const [straat, setStraat] = useState<{ station: string; grond: Grond } | null>(null);

  useEffect(() => {
    const stop = new AbortController();
    let klok: ReturnType<typeof setTimeout>;
    const haal = () => {
      ovService.grond(station, stop.signal).then(
        (grond) => !stop.signal.aborted && setStraat({ station, grond }),
        () => {
          if (!stop.signal.aborted) klok = setTimeout(haal, OPNIEUW_MS);
        },
      );
    };
    haal();
    return () => {
      stop.abort();
      clearTimeout(klok);
    };
  }, [station]);

  return straat?.station === station ? straat.grond : null;
}
