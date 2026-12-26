import L from 'leaflet';
import type { Etappe } from '@/services/ov/types';
import styles from './LivekaartScherm.module.css';
import { padVan, stopsVan } from './reisOpKaart';

export const BLAUW = '#0d1b4c';
const STIPPELS = '1 9';

/** Tekent één rit of looproute; de gekozen etappe is dikker en heeft namen bij de haltes. */
export function tekenEtappe(etappe: Etappe, actief: boolean, laag: L.LayerGroup) {
  const lopen = etappe.soort === 'lopen';
  const kleur = etappe.lijn?.kleur ?? BLAUW;
  const stijl = actief ? { weight: 6, opacity: 0.9 } : { weight: 3, opacity: 0.55 };
  L.polyline(padVan(etappe), { color: kleur, dashArray: lopen ? STIPPELS : undefined, interactive: false, ...stijl }).addTo(laag);
  if (lopen && !actief) return;
  for (const { plek, halte, eindpunt } of stopsVan(etappe)) {
    const stip = L.circleMarker(plek, { radius: eindpunt ? 6 : 3, color: BLAUW, weight: 2, fillColor: '#ffffff', fillOpacity: 1 });
    // Als tekst, niet als HTML: de inhoud komt van buiten.
    const label = Object.assign(document.createElement('span'), { textContent: halte });
    stip.bindTooltip(label, { permanent: eindpunt && actief, direction: 'right', offset: [6, 0], className: styles.halte });
    stip.addTo(laag);
  }
}
