import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { STRAAL_M } from '../spoor/wereld';

/** Meer pixels per verzoek geeft PDOK niet. */
const BEELD_PX = 2048;
export const KAARTVLAK = '#ebe8f7';
const KLEUREN = { vlak: rgb(KAARTVLAK), groen: rgb('#cfe9dc'), water: rgb('#6fc3e2'), weg: rgb('#fbfaff'), hoofdweg: rgb('#ffe0bd') };

function rgb(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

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

async function laadLaag(laag: string, plek: Coordinaat): Promise<ImageData> {
  const adres = wmsAdres('brt/top10nl', laag, 'image/png', plek, STRAAL_M);
  const beeld = await new THREE.ImageLoader().setCrossOrigin('anonymous').loadAsync(adres);
  const stift = new OffscreenCanvas(BEELD_PX, BEELD_PX).getContext('2d')!;
  stift.drawImage(beeld, 0, 0);
  return stift.getImageData(0, 0, BEELD_PX, BEELD_PX);
}

/** Eigen kaartstijl: water, groen en wegen uit de topografische kaart in rustige KLEUREN. */
export async function tekenKaart(plek: Coordinaat): Promise<THREE.Texture> {
  const [terrein, water, wegen] = await Promise.all(['terrein', 'waterdeel', 'wegdeel'].map((laag) => laadLaag(laag, plek)));
  const doel = new ImageData(BEELD_PX, BEELD_PX);
  for (let i = 0; i < doel.data.length; i += 4) {
    const [r, g, b] = [terrein!.data[i]!, terrein!.data[i + 1]!, terrein!.data[i + 2]!];
    const onder = g > r + 12 && g > b + 25 ? KLEUREN.groen : KLEUREN.vlak;
    const dekWater = water!.data[i + 3]! / 255;
    const dekWeg = wegen!.data[i + 3]! / 255;
    // Doorgaande wegen zijn in de bron geel of oranje, straten wit en voetgebied zalm.
    const weg = wegen!.data[i + 2]! < 60 ? KLEUREN.hoofdweg : KLEUREN.weg;
    for (let k = 0; k < 3; k++) {
      const metWater = onder[k]! + (KLEUREN.water[k]! - onder[k]!) * dekWater;
      doel.data[i + k] = metWater + (weg[k]! - metWater) * dekWeg;
    }
    doel.data[i + 3] = 255;
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = BEELD_PX;
  canvas.getContext('2d')!.putImageData(doel, 0, 0);
  return alsKleurbeeld(new THREE.CanvasTexture(canvas));
}
