import type L from 'leaflet';
import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import type { Coordinaat } from '@/services/ov/types';
import { kiesPassend, PUNTEN, type Kaartpunt } from './punten';
import { Puntteken } from './Puntteken';
import styles from './Vliegkaart.module.css';

interface Props {
  gekozen: Kaartpunt | null;
  /** Waar je net vloog. */
  hier: Coordinaat | null;
  onKies: (punt: Kaartpunt) => void;
}

/** Leaflet weet of de laatste aanraking slepen was, maar dat staat niet in zijn types. */
type Sleper = L.Handler & { moved: () => boolean };

/** Zo ver buiten beeld staan de punten er al, dan zie je ze bij het slepen meteen. */
const RAND = 0.3;

/** De punten op de kaart, als gewone knoppen: ze werken ook met een toetsenbord en een schermlezer. */
export function Puntenlaag({ gekozen, hier, onKies }: Props) {
  const kaart = useLeafletKaart();
  const [stand, setStand] = useState(() => ({ zoom: kaart.getZoom(), beeld: kaart.getBounds().pad(RAND) }));

  useEffect(() => {
    const ververs = () => setStand({ zoom: kaart.getZoom(), beeld: kaart.getBounds().pad(RAND) });
    kaart.on('moveend resize', ververs);
    return () => void kaart.off('moveend resize', ververs);
  }, [kaart]);

  // Voor het hele land in één keer: zo verspringt er niets als je sleept.
  const passend = useMemo(() => kiesPassend(PUNTEN, (plek) => kaart.project(plek, stand.zoom), gekozen), [kaart, stand.zoom, gekozen]);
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
    <ul className={`${styles.punten} leaflet-zoom-hide`} aria-label="Plekken op de kaart">
      {hier && <li className={styles.hier} style={plaatsVan(hier)}><span className="alleen-voorlezen">Hier vloog je net</span></li>}
      {passend.filter(({ punt: { id, plek } }) => id === gekozen?.id || stand.beeld.contains(plek)).map(({ punt, kant }) => (
        <li key={punt.id} style={plaatsVan(punt.plek)}>
          <button
            type="button"
            data-soort={punt.start ? 'start' : 'vliegen'}
            data-kant={kant}
            aria-pressed={punt.id === gekozen?.id}
            aria-label={`${punt.naam}. ${punt.uitleg}`}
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
