import L from 'leaflet';
import { useEffect } from 'react';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import { zelfdeSpoor } from '@/lib/spoor';
import type { Plattegrond } from '@/services/ov/types';
import styles from './PlattegrondLaag.module.css';
import { bordtekst, hoogteTekst, NAAM, PERRON_KLEUR, SPOOR_KLEUR, TRAP_KLEUR } from './plattegrondStijl';
import { TRAPICOON } from './trapicoon';

const BORD_AFSTAND_PX = 24;

interface Props {
  plattegrond: Plattegrond;
  /** Sporen uit de reis, om te laten opvallen. */
  sporen: string[];
}

export function PlattegrondLaag({ plattegrond, sporen }: Props) {
  const kaart = useLeafletKaart();

  useEffect(() => {
    const laag = L.layerGroup();
    for (const { lijn, soort, hoogte } of plattegrond.sporen) {
      const dashArray = hoogte < 0 ? '4 4' : undefined;
      L.polyline(lijn, { color: SPOOR_KLEUR[soort], weight: 1.5, dashArray, interactive: false }).addTo(laag);
    }
    for (const { vlak, soort, hoogte } of plattegrond.perrons) {
      L.polygon(vlak, { color: SPOOR_KLEUR[soort], weight: 1.5, fillColor: PERRON_KLEUR[soort], fillOpacity: 0.95 })
        .bindPopup(`${NAAM[soort]}, ${hoogteTekst(hoogte)}`)
        .addTo(laag);
    }
    for (const { vlak, hoogte } of plattegrond.trappen) {
      L.polygon(vlak, { color: TRAP_KLEUR, weight: 1.5, fillColor: TRAP_KLEUR, fillOpacity: 0.15 })
        .bindPopup(`Trap, ${hoogteTekst(hoogte)}`)
        .addTo(laag);
    }
    laag.addTo(kaart);
    const perrons = plattegrond.perrons.flatMap(({ vlak }) => vlak);
    if (perrons.length > 0) kaart.fitBounds(L.latLngBounds(perrons), { maxZoom: 18 });
    const isEigen = (nummer: string) => sporen.some((spoor) => zelfdeSpoor(spoor, nummer));
    // Eigen sporen eerst: die blijven altijd staan als nummers niet allemaal passen.
    const borden = plattegrond.nummers
      .map((bord) => ({ plek: bord.plek, html: bordtekst(bord), stijl: bord.soort, eigen: bord.soort === 'trein' && isEigen(bord.nummer) }))
      .sort((a, b) => Number(b.eigen) - Number(a.eigen));
    const trappen = plattegrond.trappen.map(({ vlak }) => ({
      plek: L.latLngBounds(vlak).getCenter(), html: TRAPICOON, stijl: 'trap' as const, eigen: false,
    }));
    const nummers = L.layerGroup().addTo(laag);

    function tekenNummers() {
      nummers.clearLayers();
      const bezet: L.Point[] = [];
      // Trappen als laatste: die passen er pas bij als je inzoomt.
      for (const { html, plek, stijl, eigen } of [...borden, ...trappen]) {
        const punt = kaart.latLngToLayerPoint(plek);
        if (!eigen && bezet.some((ander) => ander.distanceTo(punt) < BORD_AFSTAND_PX)) continue;
        bezet.push(punt);
        const icon = L.divIcon({ className: `${styles.nummer} ${styles[stijl]} ${eigen ? styles.eigen : ''}`, html, iconSize: undefined });
        L.marker(plek, { icon, interactive: false, keyboard: false, zIndexOffset: eigen ? 1000 : 0 }).addTo(nummers);
      }
    }
    tekenNummers();
    kaart.on('zoomend', tekenNummers);
    return () => {
      kaart.off('zoomend', tekenNummers);
      laag.remove();
    };
  }, [kaart, plattegrond, sporen]);

  return null;
}
