import * as THREE from 'three';
import { maakToeval, patroon, tekenvel, type Stift } from '../../basis/tekenvel';
import { PATIO_Y } from './dakplan';

/** Eén vel is drie verdiepingen hoog; daarna begint het patroon opnieuw. */
const [VEL_PX, VEL_M, RIJEN] = [[1024, 512], [14.4, 10.2], 3] as const;
const [PX_M, RIJ_PX, BAND_PX] = [VEL_PX[0] / VEL_M[0], VEL_PX[1] / RIJEN, 26];
/** Glas en panelen wisselen af in breedte, in meters. */
const BREEDTES = [0.45, 0.6, 0.6, 0.75, 0.9, 1.2] as const;
const GLAS = ['#3a6b73', '#2c5866', '#487c7f', '#284b5a', '#578589'] as const;
const PANEEL = ['#23303f', '#2a3138', '#1f2b3c', '#30383f'] as const;
const STIJL = '#0b0f11';

/** Rij ronde lenzen met een lichte bovenkant en een donkere onderkant: van dichtbij lijken ze bol. */
function lenzen(stift: Stift, x: number, y: number, breed: number, hoog: number) {
  const aantal = Math.min(4, Math.max(2, Math.round(breed / PX_M / 0.24)));
  const maat = breed / aantal;
  for (let op = y + maat / 2; op < y + hoog - maat / 3; op += maat) {
    for (let i = 0; i < aantal; i++) {
      const [mx, r] = [x + (i + 0.5) * maat, maat * 0.4];
      const bol = stift.createRadialGradient(mx - r * 0.3, op - r * 0.45, r * 0.1, mx, op, r);
      bol.addColorStop(0, 'rgba(196, 214, 226, 0.75)');
      bol.addColorStop(0.45, 'rgba(92, 112, 132, 0.45)');
      bol.addColorStop(1, 'rgba(6, 10, 16, 0.6)');
      stift.fillStyle = bol;
      stift.beginPath();
      stift.arc(mx, op, r, 0, Math.PI * 2);
      stift.fill();
    }
  }
}

function tekenGevel(stift: Stift) {
  const toeval = maakToeval(41);
  const kies = <T>(lijst: readonly T[]): T => lijst[Math.floor(toeval() * lijst.length)]!;
  for (let rij = 0; rij < RIJEN; rij++) {
    const y = rij * RIJ_PX;
    for (let x = 0; x < VEL_PX[0];) {
      let breed = kies(BREEDTES) * PX_M;
      // Een laatste restje hoort bij de vorige strook, zodat het vel aansluit.
      if (VEL_PX[0] - x - breed < BREEDTES[0] * PX_M) breed = VEL_PX[0] - x;
      const paneel = toeval() < 0.45;
      const verloop = stift.createLinearGradient(0, y, 0, y + RIJ_PX);
      const tint = kies(paneel ? PANEEL : GLAS);
      verloop.addColorStop(0, tint);
      verloop.addColorStop(1, paneel ? tint : '#1d4650');
      stift.fillStyle = verloop;
      stift.fillRect(x, y, breed, RIJ_PX);
      if (paneel) lenzen(stift, x + 2, y, breed - 4, RIJ_PX - BAND_PX);
      stift.fillStyle = 'rgba(16, 24, 32, 0.72)';
      stift.fillRect(x, y + RIJ_PX - BAND_PX, breed, BAND_PX);
      stift.fillStyle = STIJL;
      stift.fillRect(x, y, 3, RIJ_PX);
      x += breed;
    }
    stift.fillStyle = STIJL;
    stift.fillRect(0, y, VEL_PX[0], 3);
    stift.fillRect(0, y + RIJ_PX - BAND_PX, VEL_PX[0], 2);
  }
}

/** Een paar kamers waar binnen warm licht brandt. Overdag valt dat weg tegen de zon. */
function kamerlicht(): THREE.CanvasTexture {
  const toeval = maakToeval(7);
  const beeld = new THREE.CanvasTexture(tekenvel(96, 12, (stift) => {
    stift.fillStyle = '#000000';
    stift.fillRect(0, 0, 96, 12);
    for (let i = 0; i < 6; i++) {
      stift.fillStyle = toeval() < 0.5 ? '#ff9a45' : '#d9782c';
      stift.fillRect(Math.floor(toeval() * 90), Math.floor(toeval() * RIJEN) * 4, 2 + Math.floor(toeval() * 5), 3);
    }
  }));
  beeld.wrapS = beeld.wrapT = THREE.RepeatWrapping;
  beeld.repeat.set(1 / (VEL_M[0] * 3), 1 / VEL_M[1]);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.magFilter = THREE.NearestFilter;
  return beeld;
}

/**
 * De verdiepingen: blauwgroen glas en donkere panelen met lenzen, om en om in wisselende breedtes. De verdeling is naar foto's van de
 * eigenaar. Hoe blauw of grijs het lijkt, komt uit de lucht die erin spiegelt.
 */
export function maakGevelstof(): THREE.MeshStandardMaterial {
  const [map, emissiveMap] = [patroon([...VEL_PX], [...VEL_M], tekenGevel), kamerlicht()];
  map.offset.y = emissiveMap.offset.y = -PATIO_Y / VEL_M[1];
  return new THREE.MeshStandardMaterial({
    map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0.06, envMapIntensity: 1.8,
    roughness: 0.2, metalness: 0.55, vertexColors: true, side: THREE.DoubleSide,
  });
}

/** De begane grond van het kantoor: grote donkere, spiegelende ruiten met dunne stijlen. */
export const maakPuistof = () => new THREE.MeshStandardMaterial({
  map: patroon([128, 128], [2.4, 3.1], (stift) => {
    stift.fillStyle = '#263236';
    stift.fillRect(0, 0, 128, 128);
    stift.fillStyle = '#050708';
    stift.fillRect(0, 0, 5, 128);
    stift.fillRect(0, 0, 128, 3);
  }),
  envMapIntensity: 2, roughness: 0.12, metalness: 0.5, vertexColors: true, side: THREE.DoubleSide,
});

/** Onderkant van de overstek: gladde, warme lichte panelen met dunne naden. */
export const maakOnderkant = () => new THREE.MeshStandardMaterial({
  map: patroon([128, 128], [3.6, 1.8], (stift) => {
    stift.fillStyle = '#d3c0b2';
    stift.fillRect(0, 0, 128, 128);
    stift.fillStyle = '#a89789';
    stift.fillRect(0, 0, 1, 128);
    stift.fillRect(0, 0, 128, 2);
  }),
  roughness: 0.6,
});
