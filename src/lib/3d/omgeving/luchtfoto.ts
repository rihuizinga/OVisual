import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';

/** Meer pixels per verzoek geeft PDOK niet. */
const BEELD_PX = 2048;

/** Adres van een vierkant kaartbeeld van PDOK rond een punt. */
function wmsAdres(dienst: string, laag: string, formaat: string, { lat, lng }: Coordinaat, straal: number, pixels = BEELD_PX): string {
  const breedte = straal / 111_320;
  const lengte = breedte / Math.cos((lat * Math.PI) / 180);
  const vraag = new URLSearchParams({
    service: 'WMS',
    version: '1.3.0',
    request: 'GetMap',
    layers: laag,
    styles: '',
    crs: 'EPSG:4326',
    bbox: [lat - breedte, lng - lengte, lat + breedte, lng + lengte].join(','),
    width: String(pixels),
    height: String(pixels),
    format: formaat,
  });
  if (formaat === 'image/png') vraag.set('transparent', 'true');
  return `https://service.pdok.nl/${dienst}/wms/v1_0?${vraag}`;
}

function alsKleurbeeld<T extends THREE.Texture>(textuur: T): T {
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 8;
  return textuur;
}

export function laadLuchtfoto(plek: Coordinaat, straal: number, klaar: () => void, pixels?: number): THREE.Texture {
  const adres = wmsAdres('hwh/luchtfotorgb', 'Actueel_orthoHR', 'image/jpeg', plek, straal, pixels);
  return alsKleurbeeld(new THREE.TextureLoader().setCrossOrigin('anonymous').load(adres, klaar));
}
