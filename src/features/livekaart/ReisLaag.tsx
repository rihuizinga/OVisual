import L from 'leaflet';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import { klok } from '@/lib/nederlandseTijd';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Etappe } from '@/services/ov/types';
import styles from './LivekaartScherm.module.css';
import { BLAUW, tekenEtappe } from './lijnen';
import { padVan, standTekst } from './reisOpKaart';

interface Props {
  etappes: Etappe[];
  gevolgd: Etappe;
}

/** Rechts is ruimte voor de namen van haltes, onder voor de knop. */
const RUIMTE: L.FitBoundsOptions = { paddingTopLeft: [40, 56], paddingBottomRight: [210, 88] };
const VERVERS_MS = 10_000;
const GEEL = '#ffcc33';

/** Route en stations van de reis, met de live positie van elke trein daarin. */
export function ReisLaag({ etappes, gevolgd }: Props) {
  const kaart = useLeafletKaart();
  const haal = useCallback(
    (signal: AbortSignal) => {
      const ritten = etappes.flatMap(({ ritnummer }) => ritnummer ?? []);
      return ritten.length > 0 ? ovService.treinposities(ritten, signal) : Promise.resolve([]);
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
    for (const etappe of etappes) tekenEtappe(etappe, etappe === gevolgd, laag);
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
    const punten = [...(eigen ? [eigen] : []), ...padVan(gevolgd)];
    const maxZoom = gevolgd.soort === 'lopen' ? 18 : 15;
    if (punten.length > 0) kaart.fitBounds(L.latLngBounds(punten.map(({ lat, lng }) => [lat, lng])), { ...RUIMTE, maxZoom });
  }, [kaart, treinen, eigen, gevolgd]);

  if (!gevolgd.ritnummer) return null;
  return (
    <p className={styles.stand} role="status">
      {fout ? 'Positie ophalen lukt nu niet.' : !treinen ? 'Positie ophalen…' : standTekst(gevolgd.ritnummer, eigen, klok)}
    </p>
  );
}
