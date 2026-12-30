import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Coordinaat } from '@/services/ov/types';
import styles from './Kaart.module.css';
import { KaartContext } from './kaartContext';

interface Props {
  /** Beginpunt; daarna bepaalt de reiziger wat er in beeld is. */
  midden: Coordinaat;
  zoom: number;
  label: string;
  /** Bronnen staan in de uitleg van het scherm; zet ze daar altijd bij. */
  children?: ReactNode;
}

const TEGELS = 'https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/grijs/EPSG:3857/{z}/{x}/{y}.png';

/** Leaflet rondt een zoombeweging pas na een kwart seconde af. Is de kaart dan al weg, dan gaat dat mis; dus zeggen we die eerst af. */
function ruimOp(kaart: L.Map) {
  Object.assign(kaart, { _animatingZoom: false });
  kaart.remove();
}

export function Kaart({ midden, zoom, label, children }: Props) {
  const houder = useRef<HTMLDivElement>(null);
  const begin = useRef({ midden, zoom });
  const [kaart, setKaart] = useState<L.Map | null>(null);

  useEffect(() => {
    const nieuw = L.map(houder.current!, { preferCanvas: true, minZoom: 7, maxZoom: 19, attributionControl: false, zoomControl: false });
    L.control.zoom({ zoomInTitle: 'Inzoomen', zoomOutTitle: 'Uitzoomen' }).addTo(nieuw);
    nieuw.setView(begin.current.midden, begin.current.zoom);
    L.tileLayer(TEGELS, { maxZoom: 19 }).addTo(nieuw);
    setKaart(nieuw);
    return () => {
      // Lagen mogen een opgeruimde kaart niet meer gebruiken als dit scherm terugkomt.
      setKaart(null);
      ruimOp(nieuw);
    };
  }, []);

  return (
    <div className={styles.kader}>
      <div ref={houder} className={styles.kaart} role="region" aria-label={label} />
      {kaart && <KaartContext value={kaart}>{children}</KaartContext>}
    </div>
  );
}
