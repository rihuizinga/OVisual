import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { isZuinig } from '../licht/zuinig';

/** Meer pixels per verzoek geeft PDOK niet. */
const BEELD_PX = 2048;
/** Op een telefoon scheelt dit per foto 17 MB. */
const ZUINIG_PX = 1024;

/** Adres van een vierkant kaartbeeld van PDOK rond een punt. */
function wmsAdres(
  dienst: string, laag: string, formaat: string, { lat, lng }: Coordinaat, straal: number, pixels = isZuinig() ? ZUINIG_PX : BEELD_PX,
): string {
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

/** Grijs als een gewone straat: zonder dit is de grond zwart tot de foto er is. */
const NOG_GEEN_FOTO = [138, 141, 144, 255];

/** Is de echte foto er al, en niet alleen de grijze plek ervoor? */
export function fotoIsEr({ image }: THREE.Texture): boolean {
  const beeld = image as Partial<HTMLImageElement> | null | undefined;
  return Boolean(beeld?.complete && beeld.width);
}

export function laadLuchtfoto(plek: Coordinaat, straal: number, klaar: () => void, pixels?: number): THREE.Texture {
  const adres = wmsAdres('hwh/luchtfotorgb', 'Actueel_orthoHR', 'image/jpeg', plek, straal, pixels);
  const foto: THREE.Texture = new THREE.TextureLoader().setCrossOrigin('anonymous').load(adres, () => {
    // De foto is groter dan het grijze puntje, dus de grafische kaart moet er een nieuwe plek voor maken.
    foto.dispose();
    klaar();
  });
  if (typeof ImageData !== 'undefined') {
    foto.image = new ImageData(new Uint8ClampedArray(NOG_GEEN_FOTO), 1, 1);
    foto.needsUpdate = true;
  }
  return alsKleurbeeld(foto);
}
