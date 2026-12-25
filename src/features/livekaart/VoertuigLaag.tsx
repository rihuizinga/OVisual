import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import type { VoertuigPositie } from '@/services/ov/types';
import { SOORT_KLEUR } from './soortKleur';
import { voertuigTekst } from './voertuigTekst';

interface Props {
  voertuigen: VoertuigPositie[];
  /** Treinnummer dat extra opvalt. */
  gevolgd?: string;
}

export function VoertuigLaag({ voertuigen, gevolgd }: Props) {
  const kaart = useLeafletKaart();
  const stippen = useRef(new Map<string, L.CircleMarker>());

  useEffect(() => {
    const bekend = stippen.current;
    const over = new Set(bekend.keys());
    for (const voertuig of voertuigen) {
      over.delete(voertuig.id);
      let stip = bekend.get(voertuig.id);
      if (!stip) {
        const uitgelicht = voertuig.soort === 'trein' && voertuig.nummer === gevolgd;
        stip = L.circleMarker(voertuig, {
          radius: uitgelicht ? 12 : voertuig.soort === 'trein' ? 7 : 5,
          color: uitgelicht ? '#003082' : '#ffffff',
          weight: uitgelicht ? 4 : 1.5,
          fillColor: uitgelicht ? '#ffc917' : SOORT_KLEUR[voertuig.soort],
          fillOpacity: 1,
        })
          .bindPopup('')
          .addTo(kaart);
        bekend.set(voertuig.id, stip);
      }
      stip.setLatLng(voertuig);
      // Als tekst, niet als HTML: de inhoud komt van buiten.
      stip.setPopupContent(Object.assign(document.createElement('span'), { textContent: voertuigTekst(voertuig) }));
    }
    for (const id of over) {
      bekend.get(id)?.remove();
      bekend.delete(id);
    }
  }, [kaart, voertuigen, gevolgd]);

  return null;
}
