import { useCallback, useEffect, useState } from 'react';
import { leesKompas, type Kijkrichting, type KompasMeting } from './leesKompas';

export interface EigenPlek {
  lat: number;
  lng: number;
  /** Straal in meters. */
  nauwkeurigheid: number;
}

type MetToestemming = { requestPermission?: () => Promise<'granted' | 'denied'> };

/**
 * Locatie en kijkrichting van de telefoon. Begint pas na `start`, dat uit een
 * tik moet komen: een iPhone vraagt anders geen toestemming voor het kompas.
 * De gegevens blijven op het apparaat.
 */
export function useEigenPlek() {
  const [aan, setAan] = useState(false);
  const [plek, setPlek] = useState<EigenPlek | null>(null);
  const [richting, setRichting] = useState<Kijkrichting | null>(null);
  const [fout, setFout] = useState<string | null>(null);

  const start = useCallback(async () => {
    setFout(null);
    if (!('geolocation' in navigator) || !isSecureContext) {
      setFout('Je locatie is hier niet beschikbaar.');
      return;
    }
    const kompas = globalThis.DeviceOrientationEvent as unknown as MetToestemming | undefined;
    // Weigeren mag: de locatie werkt ook zonder kijkrichting.
    await kompas?.requestPermission?.().catch(() => undefined);
    setAan(true);
  }, []);

  useEffect(() => {
    if (!aan) return;
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setFout(null);
        setPlek({ lat: coords.latitude, lng: coords.longitude, nauwkeurigheid: coords.accuracy });
      },
      (melding) => {
        const geweigerd = melding.code === melding.PERMISSION_DENIED;
        setFout(geweigerd ? 'Geef toestemming voor je locatie om jezelf op de kaart te zien.' : 'Je locatie is nu niet te bepalen.');
        if (geweigerd) setAan(false);
      },
      { enableHighAccuracy: true },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [aan]);

  useEffect(() => {
    if (!aan) return;
    const naam = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    const meet = (event: Event) => {
      const nieuw = leesKompas(event as Event & KompasMeting, screen.orientation?.angle ?? 0);
      // Kleine trillingen negeren scheelt veel hertekenen.
      setRichting((oud) => (oud && nieuw && Math.abs(oud.koers - nieuw.koers) < 2 ? oud : nieuw));
    };
    window.addEventListener(naam, meet);
    return () => window.removeEventListener(naam, meet);
  }, [aan]);

  return { aan, plek, richting, fout, start };
}
