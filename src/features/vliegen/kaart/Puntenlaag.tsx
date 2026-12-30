import type L from 'leaflet';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import type { Coordinaat } from '@/services/ov/types';
import { kiesPassend, type Kaartpunt } from './punten';
import { Puntteken } from './Puntteken';
import type { Kaarthier } from './Vliegkaart';
import styles from './Vliegkaart.module.css';

interface Props {
  punten: readonly Kaartpunt[];
  gekozen: Kaartpunt | null;
  /** Waar je in de wereld staat. */
  hier: Kaarthier | null;
  onKies: (punt: Kaartpunt) => void;
}

/** Leaflet weet of de laatste aanraking slepen was, maar dat staat niet in zijn types. */
type Sleper = L.Handler & { moved: () => boolean };

/** Zo ver buiten beeld staan de punten er al, dan zie je ze bij het slepen meteen. */
const RAND = 0.3;

/** Sluit je het kaartje van een punt, dan sta je met het toetsenbord weer op dat punt, of op het eerste als het van de kaart viel. */
function useTerugNaarPunt(gekozen: Kaartpunt | null) {
  const lijst = useRef<HTMLUListElement>(null);
  const vorige = useRef(gekozen);
  useEffect(() => {
    const was = vorige.current;
    vorige.current = gekozen;
    if (!was || gekozen || document.activeElement !== document.body) return;
    const knoppen = [...lijst.current!.querySelectorAll('button')];
    (knoppen.find(({ dataset }) => dataset.punt === was.id) ?? knoppen[0])?.focus({ preventScroll: true });
  }, [gekozen]);
  return lijst;
}

/** De punten op de kaart, als gewone knoppen: ze werken ook met een toetsenbord en een schermlezer. */
export function Puntenlaag({ punten, gekozen, hier, onKies }: Props) {
  const kaart = useLeafletKaart();
  const lijst = useTerugNaarPunt(gekozen);
  const [stand, setStand] = useState(() => ({ zoom: kaart.getZoom(), beeld: kaart.getBounds().pad(RAND) }));

  useEffect(() => {
    const ververs = () => setStand({ zoom: kaart.getZoom(), beeld: kaart.getBounds().pad(RAND) });
    kaart.on('moveend resize', ververs);
    return () => void kaart.off('moveend resize', ververs);
  }, [kaart]);

  // Voor de hele stad in één keer: zo verspringt er niets als je sleept.
  const passend = useMemo(
    () => kiesPassend(punten, (plek) => kaart.project(plek, stand.zoom), gekozen), [punten, kaart, stand.zoom, gekozen],
  );
  const plaatsVan = (plek: Coordinaat) => {
    const { x, y } = kaart.latLngToLayerPoint(plek);
    return { transform: `translate(${x}px, ${y}px)` };
  };

  function kies(event: MouseEvent, punt: Kaartpunt) {
    event.stopPropagation();
    // Sleep je de kaart aan een knop, dan is dat geen tik. Het toetsenbord geeft altijd nul.
    if (event.detail > 0 && (kaart.dragging as Sleper).moved()) return;
    onKies(punt);
  }

  return createPortal(
    <ul ref={lijst} className={`${styles.punten} leaflet-zoom-hide`} aria-label="Plekken op de kaart">
      {hier && (
        <li className={styles.hier} style={plaatsVan(hier.plek)}>
          <svg viewBox="-24 -24 48 48" aria-hidden="true">
            <path d="M0 0L-13-20A24 24 0 0 1 13-20z" transform={`rotate(${(hier.hoek * 180) / Math.PI})`} />
            <circle r="8" />
          </svg>
          <span className="alleen-voorlezen">Hier sta je</span>
        </li>
      )}
      {passend.filter(({ punt: { id, plek } }) => id === gekozen?.id || stand.beeld.contains(plek)).map(({ punt, kant }) => (
        <li key={punt.id} style={plaatsVan(punt.plek)}>
          <button
            type="button"
            data-soort={punt.start ? 'start' : 'plek'}
            data-kant={kant}
            data-punt={punt.id}
            aria-pressed={punt.id === gekozen?.id}
            aria-label={[punt.naam, punt.uitleg].filter(Boolean).join('. ')}
            onClick={(event) => kies(event, punt)}
          >
            <span className={styles.teken}><Puntteken soort={punt.soort} /></span>
            {kant !== 'geen' && punt.kort}
          </button>
        </li>
      ))}
    </ul>,
    kaart.getPane('markerPane')!,
  );
}
