import L from 'leaflet';
import { useEffect } from 'react';
import { Kaart } from '@/components/kaart/Kaart';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import { magBewegen } from '@/lib/beweging';
import type { Coordinaat } from '@/services/ov/types';
import { Gekozen } from './Gekozen';
import { Puntenlaag } from './Puntenlaag';
import { PUNTEN, type Kaartpunt } from './punten';
import styles from './Vliegkaart.module.css';

interface Props {
  gekozen: Kaartpunt | null;
  /** Waar je net vloog. */
  hier: Coordinaat | null;
  onKies: (punt: Kaartpunt | null) => void;
  onBegin: (punt: Kaartpunt) => void;
}

const NEDERLAND: L.LatLngBoundsLiteral = [[50.75, 3.36], [53.55, 7.22]];
const [MIDDEN, LAND_ZOOM]: [Coordinaat, number] = [{ lat: 52.2, lng: 5.3 }, 7];
/** In een stad zie je straten en losse gebouwen; bij een gebouw wil je dichterbij dan bij een station. */
const [STAD_ZOOM, STATION_ZOOM, GEBOUW_ZOOM] = [16, 14, 17];
/** Onderin staat wat je koos, linksboven staan de knoppen van de kaart. */
const RUIMTE: L.FitBoundsOptions = { paddingTopLeft: [64, 40], paddingBottomRight: [120, 200] };

/** Genoeg voor de tekens en namen aan de rand. */
const STADSRAND: L.FitBoundsOptions = { padding: [24, 32] };

/** Steden waar je bij meer dan alleen het station kunt beginnen, of waar je vaak heen wilt. */
const STEDEN: readonly [naam: string, codes: readonly string[]][] = [
  ['Delft', ['DT']], ['Rotterdam', ['RTD']], ['Den Haag', ['GV', 'GVC']], ['Utrecht', ['UT']], ['Amsterdam', ['ASD']],
];

const vakVan = (codes: readonly string[]) =>
  L.latLngBounds(PUNTEN.filter(({ start }) => start && codes.includes(start.station.id)).map(({ plek }) => plek));

/** Knoppen om de kaart te verplaatsen zonder te slepen. */
function Steden() {
  const kaart = useLeafletKaart();
  const toon = (vak: L.LatLngBoundsExpression, opties: L.FitBoundsOptions = {}) =>
    void kaart.fitBounds(vak, { maxZoom: STAD_ZOOM, animate: magBewegen(), ...opties });
  return (
    <ul className={styles.steden} aria-label="Ga op de kaart naar">
      <li><button type="button" onClick={() => toon(NEDERLAND)}>Heel Nederland</button></li>
      {STEDEN.map(([naam, codes]) => (
        <li key={naam}><button type="button" onClick={() => toon(vakVan(codes), STADSRAND)}>{naam}</button></li>
      ))}
    </ul>
  );
}

/** Schuift de kaart zo dat je ziet wat je koos, ook als je het in de zoeklijst vond. */
function Volg({ punt }: { punt: Kaartpunt }) {
  const kaart = useLeafletKaart();
  useEffect(() => {
    const [zoom, animate] = [kaart.getZoom(), magBewegen()];
    if (kaart.getBounds().contains(punt.plek) && zoom >= STATION_ZOOM - 2) return void kaart.panInside(punt.plek, { ...RUIMTE, animate });
    const dichtbij = punt.soort === 'station' || punt.soort === 'vliegen' ? STATION_ZOOM : GEBOUW_ZOOM;
    kaart.setView(punt.plek, Math.max(zoom, dichtbij), { animate });
  }, [kaart, punt]);
  return null;
}

/** Eén kaart van Nederland om te kiezen waar je begint: lopend bij een station of gebouw, of vliegend. */
export function Vliegkaart({ gekozen, hier, onKies, onBegin }: Props) {
  return (
    <div className={styles.vak}>
      <Kaart midden={hier ?? MIDDEN} zoom={hier ? STATION_ZOOM : LAND_ZOOM} label="Kaart van Nederland">
        <Puntenlaag gekozen={gekozen} hier={hier} onKies={onKies} />
        {gekozen && <Volg punt={gekozen} />}
        {gekozen && <Gekozen punt={gekozen} onBegin={() => onBegin(gekozen)} onSluit={() => onKies(null)} />}
        <Steden />
      </Kaart>
    </div>
  );
}
