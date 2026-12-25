import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { useEigenPlek } from '@/lib/kompas/useEigenPlek';
import styles from './EigenPlekLaag.module.css';
import { useLeafletKaart } from './kaartContext';

/** Halve breedte van de kegel als het toestel geen afwijking meldt. */
const STANDAARD_HOEK = 30;

function kegel(onzekerheid: number | null): string {
  const hoek = (Math.min(80, Math.max(15, onzekerheid ?? STANDAARD_HOEK)) * Math.PI) / 180;
  const [x, y] = [Math.sin(hoek) * 46, Math.cos(hoek) * 46];
  return `M50 50 L${50 - x} ${50 - y} A46 46 0 0 1 ${50 + x} ${50 - y} Z`;
}

/** Knop en blauwe stip met kijkrichting. */
export function EigenPlekLaag() {
  const kaart = useLeafletKaart();
  const { aan, plek, richting, fout, start } = useEigenPlek();
  const stip = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!plek) return;
    if (!stip.current) {
      const icon = L.divIcon({
        className: '',
        iconSize: [100, 100],
        html: `<svg viewBox="0 0 100 100" class="${styles.plek}"><path/><circle cx="50" cy="50" r="9"/></svg>`,
      });
      stip.current = L.marker(plek, { icon, interactive: false, zIndexOffset: 1000 }).addTo(kaart);
      kaart.setView(plek, Math.max(kaart.getZoom(), 16));
    }
    stip.current.setLatLng(plek);
  }, [kaart, plek]);

  useEffect(() => {
    const pad = stip.current?.getElement()?.querySelector('path');
    if (!pad) return;
    pad.setAttribute('d', richting ? kegel(richting.onzekerheid) : '');
    pad.setAttribute('transform', `rotate(${richting?.koers ?? 0} 50 50)`);
  }, [richting, plek]);

  return (
    <div className={styles.bediening}>
      {fout && <p role="alert">{fout}</p>}
      <button type="button" onClick={() => (plek ? kaart.setView(plek, Math.max(kaart.getZoom(), 16)) : void start())}>
        {aan && !plek && !fout ? 'Locatie zoeken…' : 'Mijn plek en richting'}
      </button>
    </div>
  );
}
