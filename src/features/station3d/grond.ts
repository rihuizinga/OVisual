import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { maakVorm } from './bouwStation';
import type { Punt } from './spoorpad';
import { STRAAL_M } from './wereld';

const BEELD_PX = 2048;
const KAART = { vlak: '#ebe8f7', groen: '#cfe9dc', water: '#6fc3e2', weg: '#fbfaff', hoofdweg: '#ffe0bd' };

function wmsAdres(dienst: string, laag: string, formaat: string, { lat, lng }: Coordinaat): string {
  const breedte = STRAAL_M / 111_320;
  const lengte = breedte / Math.cos((lat * Math.PI) / 180);
  const vraag = new URLSearchParams({
    service: 'WMS', version: '1.3.0', request: 'GetMap', layers: laag, styles: '', crs: 'EPSG:4326',
    bbox: [lat - breedte, lng - lengte, lat + breedte, lng + lengte].join(','), width: String(BEELD_PX), height: String(BEELD_PX), format: formaat,
  });
  if (formaat === 'image/png') vraag.set('transparent', 'true');
  return `https://service.pdok.nl/${dienst}/wms/v1_0?${vraag}`;
}

async function laadLaag(laag: string, plek: Coordinaat): Promise<ImageData> {
  const beeld = await new THREE.ImageLoader().setCrossOrigin('anonymous').loadAsync(wmsAdres('brt/top10nl', laag, 'image/png', plek));
  const stift = new OffscreenCanvas(BEELD_PX, BEELD_PX).getContext('2d')!;
  stift.drawImage(beeld, 0, 0);
  return stift.getImageData(0, 0, BEELD_PX, BEELD_PX);
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Eigen kaartstijl: water, groen en wegen uit de topografische kaart in rustige kleuren. */
async function tekenKaart(plek: Coordinaat): Promise<THREE.Texture> {
  const [terrein, water, wegen] = await Promise.all(['terrein', 'waterdeel', 'wegdeel'].map((laag) => laadLaag(laag, plek)));
  const doel = new ImageData(BEELD_PX, BEELD_PX);
  const kleuren = { vlak: rgb(KAART.vlak), groen: rgb(KAART.groen), water: rgb(KAART.water), weg: rgb(KAART.weg), hoofdweg: rgb(KAART.hoofdweg) };
  for (let i = 0; i < doel.data.length; i += 4) {
    const [r, g, b] = [terrein!.data[i]!, terrein!.data[i + 1]!, terrein!.data[i + 2]!];
    const onder = g > r + 12 && g > b + 25 ? kleuren.groen : kleuren.vlak;
    const dekWater = water!.data[i + 3]! / 255;
    const dekWeg = wegen!.data[i + 3]! / 255;
    // Doorgaande wegen zijn in de bron geel of oranje, straten wit en voetgebied zalm.
    const weg = wegen!.data[i + 2]! < 60 ? kleuren.hoofdweg : kleuren.weg;
    for (let k = 0; k < 3; k++) {
      const metWater = onder[k]! + (kleuren.water[k]! - onder[k]!) * dekWater;
      doel.data[i + k] = metWater + (weg[k]! - metWater) * dekWeg;
    }
    doel.data[i + 3] = 255;
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = BEELD_PX;
  canvas.getContext('2d')!.putImageData(doel, 0, 0);
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 8;
  return textuur;
}

const vierkant = (r: number): Punt[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

/** Grond met openingen waar trappen naar beneden gaan; als luchtfoto of als kaart. */
export function maakGrond(plek: Coordinaat, gaten: Punt[][], vraagBeeld: () => void) {
  const foto = new THREE.TextureLoader().setCrossOrigin('anonymous').load(wmsAdres('hwh/luchtfotorgb', 'Actueel_orthoHR', 'image/jpeg', plek), vraagBeeld);
  foto.colorSpace = THREE.SRGBColorSpace;
  foto.anisotropy = 8;
  const vorm = new THREE.ShapeGeometry(maakVorm(vierkant(STRAAL_M), gaten));
  const [punt, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < punt.count; i++) uv.setXY(i, punt.getX(i) / (STRAAL_M * 2) + 0.5, punt.getY(i) / (STRAAL_M * 2) + 0.5);
  const echt = new THREE.MeshStandardMaterial({ map: foto, roughness: 0.85 });
  const kaart = new THREE.MeshStandardMaterial({ color: KAART.vlak, roughness: 1 });
  const binnen = new THREE.Mesh(vorm, echt);
  const buiten = new THREE.Mesh(
    new THREE.ShapeGeometry(maakVorm(vierkant(3000), [vierkant(STRAAL_M - 1)])),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
  );
  buiten.position.y = -0.3;
  binnen.receiveShadow = true;
  const groep = new THREE.Group().add(binnen, buiten);
  groep.children.forEach((deel) => deel.rotateX(-Math.PI / 2));
  let kaartGevraagd = false;
  let gestopt = false;

  return {
    groep,
    foto,
    alsKaart(aan: boolean) {
      binnen.material = aan ? kaart : echt;
      buiten.material.color.set(aan ? KAART.vlak : '#4d4a48');
      if (!aan || kaartGevraagd) return;
      kaartGevraagd = true;
      tekenKaart(plek).then(
        (textuur) => {
          if (gestopt) return textuur.dispose();
          kaart.map = textuur;
          kaart.color.set('#ffffff');
          kaart.needsUpdate = true;
          vraagBeeld();
        },
        // Zonder kaartlagen blijft de effen ondergrond staan.
        () => {},
      );
    },
    opruimen() {
      gestopt = true;
      foto.dispose();
      kaart.map?.dispose();
    },
  };
}
