import L from 'leaflet';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import { klok } from '@/lib/nederlandseTijd';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Etappe } from '@/services/ov/types';
import styles from './LivekaartScherm.module.css';
import { standTekst, stopsVan } from './reisOpKaart';

interface Props {
  etappes: Etappe[];
  gevolgd: Etappe;
}

const VERVERS_MS = 10_000;
const BLAUW = '#0d1b4c';
const GEEL = '#ffcc33';

/** Route en stations van de reis, met de live positie van elke trein daarin. */
export function ReisLaag({ etappes, gevolgd }: Props) {
  const kaart = useLeafletKaart();
  const haal = useCallback(
    (signal: AbortSignal) => {
      const ritten = etappes.flatMap(({ ritnummer }) => ritnummer ?? []);
      return ovService.treinposities(ritten, signal);
    },
    [etappes],
  );
  const { data, fout } = useOphalen(haal, VERVERS_MS);
  const [treinen, setTreinen] = useState(data);
  if (data && data !== treinen) setTreinen(data);
  const eigen = treinen?.find(({ ritnummer }) => ritnummer === gevolgd.ritnummer);
  const gesprongen = useRef(false);

  useEffect(() => {
    const laag = L.layerGroup().addTo(kaart);
    for (const etappe of etappes) {
      const stops = stopsVan(etappe);
      const actief = etappe.ritnummer === gevolgd.ritnummer;
      const lijnstijl = actief ? { weight: 4, opacity: 0.8 } : { weight: 2, opacity: 0.4 };
      L.polyline(stops.map(({ plek }) => plek), { color: BLAUW, interactive: false, ...lijnstijl }).addTo(laag);
      for (const { plek, halte, eindpunt } of stops) {
        const stip = L.circleMarker(plek, { radius: eindpunt ? 6 : 3, color: BLAUW, weight: 2, fillColor: '#ffffff', fillOpacity: 1 });
        // Als tekst, niet als HTML: de inhoud komt van buiten.
        const label = Object.assign(document.createElement('span'), { textContent: halte });
        stip.bindTooltip(label, { permanent: eindpunt && actief, direction: 'right', offset: [6, 0] });
        stip.addTo(laag);
      }
    }
    return () => {
      laag.remove();
    };
  }, [kaart, etappes, gevolgd]);

  useEffect(() => {
    const laag = L.layerGroup().addTo(kaart);
    for (const trein of treinen ?? []) {
      const actief = trein.ritnummer === gevolgd.ritnummer;
      const stijl = actief ? { radius: 12, weight: 4, fillColor: GEEL } : { radius: 9, weight: 3, fillColor: '#ffffff' };
      L.circleMarker(trein, { color: BLAUW, fillOpacity: 1, ...stijl })
        .bindTooltip(`Trein ${trein.ritnummer}`, { permanent: true, direction: 'top', offset: [0, -10] })
        .addTo(laag);
    }
    return () => {
      laag.remove();
    };
  }, [kaart, treinen, gevolgd]);

  useEffect(() => {
    if (!treinen || gesprongen.current) return;
    gesprongen.current = true;
    const punten = [...(eigen ? [eigen] : []), ...stopsVan(gevolgd).map(({ plek }) => plek)];
    if (punten.length > 0) kaart.fitBounds(L.latLngBounds(punten.map(({ lat, lng }) => [lat, lng])), { padding: [48, 48], maxZoom: 14 });
  }, [kaart, treinen, eigen, gevolgd]);

  return (
    <p className={styles.stand} role="status">
      {fout ? 'Positie ophalen lukt nu niet.' : !treinen ? 'Positie ophalen…' : standTekst(gevolgd.ritnummer, eigen, klok)}
    </p>
  );
}
