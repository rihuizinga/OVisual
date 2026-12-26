import L from 'leaflet';
import { useEffect } from 'react';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import { looptekst, PIJL } from '@/lib/looptekst';
import type { Looproute } from '@/services/ov/types';
import styles from './PlattegrondLaag.module.css';

/** Looproute tussen twee sporen, met een pijlbord bij elke trap of lift. */
export function RouteLaag({ route }: { route: Looproute }) {
  const kaart = useLeafletKaart();

  useEffect(() => {
    const laag = L.layerGroup().addTo(kaart);
    const punten = route.stappen.flatMap((stap) => stap.punten);
    L.polyline(punten, { color: '#ffffff', weight: 9, interactive: false }).addTo(laag);
    L.polyline(punten, { color: '#d6006d', weight: 6, interactive: false }).addTo(laag);
    L.polyline(punten, { color: '#ffffff', weight: 2.5, interactive: false, className: styles.stroom }).addTo(laag);
    for (const stap of route.stappen) {
      if (!stap.richting) continue;
      const icon = L.divIcon({ className: styles.pijl, html: PIJL[stap.richting], iconSize: undefined });
      const midden = stap.punten[Math.floor(stap.punten.length / 2)]!;
      L.marker(midden, { icon, title: looptekst(stap), zIndexOffset: 900 }).addTo(laag);
    }
    kaart.fitBounds(L.latLngBounds(punten), { padding: [56, 56], maxZoom: 19 });
    return () => {
      laag.remove();
    };
  }, [kaart, route]);

  return null;
}
