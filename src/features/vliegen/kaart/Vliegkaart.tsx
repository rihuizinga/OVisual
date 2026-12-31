import L from 'leaflet';
import { useEffect } from 'react';
import { Kaart } from '@/components/kaart/Kaart';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import { magBewegen } from '@/lib/beweging';
import type { Coordinaat } from '@/services/ov/types';
import { Gekozen } from './Gekozen';
import { Puntenlaag } from './Puntenlaag';
import { GRENS, STAD, type Kaartpunt } from './punten';
import styles from './Vliegkaart.module.css';

export interface Kaarthier {
  vliegt?: boolean;
  plek: Coordinaat;
  /** Kijkrichting in radialen; 0 is noord, rechtsom. */
  hoek: number;
}

interface Props {
  punten: readonly Kaartpunt[];
  gekozen: Kaartpunt | null;
  hier: Kaarthier | null;
  onKies: (punt: Kaartpunt | null) => void;
  onBegin: (punt: Kaartpunt) => void;
  onWijs: (punt: Kaartpunt, land?: boolean) => void;
}

const [STAD_ZOOM, HIER_ZOOM, DICHT_ZOOM, VERST_ZOOM] = [14, 16, 17, 12];
const RAND: L.LatLngBoundsLiteral = [[GRENS.zuid, GRENS.west], [GRENS.noord, GRENS.oost]];
/** Onderin staat wat je koos, linksboven staan de knoppen van de kaart. */
const RUIMTE: L.FitBoundsOptions = { paddingTopLeft: [64, 40], paddingBottomRight: [120, 220] };

/** Houdt de kaart bij de stad: verderop is er nog niets te doen. */
function BlijfInDeStad() {
  const kaart = useLeafletKaart();
  useEffect(() => {
    kaart.setMinZoom(VERST_ZOOM);
    kaart.setMaxBounds(L.latLngBounds(RAND).pad(0.15));
  }, [kaart]);
  return null;
}

/** Schuift de kaart zo dat je ziet wat je koos, ook als je het in de zoeklijst vond. */
function Volg({ punt }: { punt: Kaartpunt }) {
  const kaart = useLeafletKaart();
  useEffect(() => {
    const [zoom, animate] = [kaart.getZoom(), magBewegen()];
    if (kaart.getBounds().contains(punt.plek) && zoom >= STAD_ZOOM) return void kaart.panInside(punt.plek, { ...RUIMTE, animate });
    kaart.setView(punt.plek, Math.max(zoom, DICHT_ZOOM), { animate });
  }, [kaart, punt]);
  return null;
}

/** Terug naar waar je staat, als je de kaart had weggeschoven. */
function NaarMij({ plek }: Pick<Kaarthier, 'plek'>) {
  const kaart = useLeafletKaart();
  return (
    <button type="button" className={styles.naarmij} onClick={() => void kaart.setView(plek, HIER_ZOOM, { animate: magBewegen() })}>
      Waar ben ik?
    </button>
  );
}

/** De kaart van de stad, met jou erop en wat je kunt kiezen. */
export function Vliegkaart({ punten, gekozen, hier, onKies, onBegin, onWijs }: Props) {
  return (
    <div className={styles.vak}>
      <Kaart midden={hier?.plek ?? STAD.midden} zoom={hier ? HIER_ZOOM : STAD_ZOOM} label={`Kaart van ${STAD.naam}`}>
        <BlijfInDeStad />
        <Puntenlaag {...{ punten, gekozen, hier, onKies }} />
        {hier && <NaarMij plek={hier.plek} />}
        {gekozen && <Volg punt={gekozen} />}
        {gekozen && (
          <Gekozen punt={gekozen} onLand={hier ? () => onWijs(gekozen, true) : undefined} onBegin={() => onBegin(gekozen)} onWijs={() => onWijs(gekozen)} onSluit={() => onKies(null)} />
        )}
      </Kaart>
    </div>
  );
}
