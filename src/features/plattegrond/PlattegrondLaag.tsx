import L from 'leaflet';
import { useEffect } from 'react';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import type { Plattegrond } from '@/services/ov/types';
import { hoogteTekst, NAAM, PERRON_KLEUR, SPOOR_KLEUR, TRAP_KLEUR } from './plattegrondStijl';

export function PlattegrondLaag({ plattegrond }: { plattegrond: Plattegrond }) {
  const kaart = useLeafletKaart();

  useEffect(() => {
    const laag = L.layerGroup();
    for (const { lijn, soort, hoogte } of plattegrond.sporen) {
      L.polyline(lijn, { color: SPOOR_KLEUR[soort], weight: 1.5, dashArray: hoogte < 0 ? '4 4' : undefined, interactive: false }).addTo(laag);
    }
    for (const { vlak, soort, hoogte } of plattegrond.perrons) {
      L.polygon(vlak, { color: SPOOR_KLEUR[soort], weight: 1.5, fillColor: PERRON_KLEUR[soort], fillOpacity: 0.85 })
        .bindPopup(`${NAAM[soort]}, ${hoogteTekst(hoogte)}`)
        .addTo(laag);
    }
    for (const { vlak, hoogte } of plattegrond.trappen) {
      L.polygon(vlak, { color: TRAP_KLEUR, weight: 1.5, fillColor: TRAP_KLEUR, fillOpacity: 0.6 })
        .bindPopup(`Trap, ${hoogteTekst(hoogte)}`)
        .addTo(laag);
    }
    laag.addTo(kaart);
    const perrons = plattegrond.perrons.flatMap(({ vlak }) => vlak);
    if (perrons.length > 0) kaart.fitBounds(L.latLngBounds(perrons), { maxZoom: 18 });
    return () => {
      laag.remove();
    };
  }, [kaart, plattegrond]);

  return null;
}
