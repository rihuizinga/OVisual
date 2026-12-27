import * as THREE from 'three';
import { maakToeval, patroon, type Stift } from '../../basis/tekenvel';
import { LAAG_M, PATIO_Y } from './dakplan';

/** Eén vel is drie verdiepingen hoog; daarna begint het patroon opnieuw. */
const RIJEN = 3;
const [VEL_PX, VEL_M] = [[1024, 512], [14.4, LAAG_M * RIJEN]] as const;
const [PX_M, RIJ_PX, LIJN_PX] = [VEL_PX[0] / VEL_M[0], VEL_PX[1] / RIJEN, 4];
/** Ruiten en dichte panelen zijn ongeveer even breed, om en om, in meters: op een foto tel je er zo'n 40 op de gevel van de gemeente. */
const BREEDTES = [1, 1.1, 1.2, 1.3, 1.4] as const;
/** Doorschijnend glas, van middenblauw naar zeegroen. */
const GLAS = ['#5f94b0', '#4f86a3', '#74a7b4', '#5b9a9c', '#7fb3b0', '#46789b', '#8fbcc6', '#6aa59c'] as const;
/** Zoveel van de ruiten hebben onder en boven een andere tint. */
const GEDEELD = 0.45;
/** Ruwheid en weerspiegeling: glad glas, matte panelen. */
const [GLASGLANS, MATGLANS] = ['rgb(0, 18, 150)', 'rgb(0, 215, 25)'];
const PANEEL = ['#4a4f54', '#53585c', '#454a50', '#5a5f63'] as const;
const STIJL = '#22282c';
/** Om de zoveel beeldpunten een nopje: bijna 10 centimeter. */
const NOP_PX = 7;

/** Fijn reliëf van kleine noppen, met een lichte bovenkant en een donkere onderkant. */
function noppen(stift: Stift, x: number, y: number, breed: number, hoog: number) {
  const aantal = Math.max(1, Math.floor(breed / NOP_PX));
  const stap = breed / aantal;
  for (let op = y + stap / 2; op < y + hoog; op += stap) {
    for (let i = 0; i < aantal; i++) {
      const mx = x + (i + 0.5) * stap;
      stift.fillStyle = 'rgba(18, 22, 27, 0.4)';
      stift.fillRect(mx - 2, op, 4, 2);
      stift.fillStyle = 'rgba(205, 215, 222, 0.35)';
      stift.fillRect(mx - 2, op - 2, 4, 2);
    }
  }
}

interface Vak {
  x: number;
  y: number;
  breed: number;
  paneel: boolean;
  tint: string;
  /** Tint van het onderste deel en waar dat begint, van boven gemeten; niet elke ruit heeft er een. */
  onder: { tint: string; vanaf: number } | null;
  /** Brandt er 's avonds licht achter deze ruit? */
  licht: boolean;
}

/** De verdeling van het hele vel, elke keer dezelfde. */
function verdeelGevel(): Vak[] {
  const toeval = maakToeval(41);
  const kies = <T>(lijst: readonly T[]): T => lijst[Math.floor(toeval() * lijst.length)]!;
  const vakken: Vak[] = [];
  for (let rij = 0; rij < RIJEN; rij++) {
    const y = rij * RIJ_PX;
    // Elke laag begint anders, zodat de panelen per verdieping verspringen.
    let paneel = rij % 2 === 1;
    for (let x = 0; x < VEL_PX[0]; paneel = !paneel) {
      let breed = kies(BREEDTES) * PX_M;
      // Een laatste restje hoort bij de vorige strook, zodat het vel aansluit.
      if (VEL_PX[0] - x - breed < BREEDTES[0] * PX_M) breed = VEL_PX[0] - x;
      const onder = !paneel && toeval() < GEDEELD ? { tint: kies(GLAS), vanaf: 0.4 + toeval() * 0.2 } : null;
      vakken.push({ x, y, breed, paneel, onder, tint: kies(paneel ? PANEEL : GLAS), licht: !paneel && toeval() < 0.16 });
      x += breed;
    }
  }
  return vakken;
}

function tekenVak(stift: Stift, { x, y, breed, paneel, tint, onder }: Vak) {
  stift.fillStyle = tint;
  stift.fillRect(x, y, breed, RIJ_PX);
  if (onder) {
    stift.fillStyle = onder.tint;
    stift.fillRect(x, y + RIJ_PX * onder.vanaf, breed, RIJ_PX * (1 - onder.vanaf));
  }
  if (paneel) noppen(stift, x + 2, y + LIJN_PX, breed - 4, RIJ_PX - LIJN_PX);
  else {
    // Bovenin spiegelt meer lucht.
    const lucht = stift.createLinearGradient(0, y, 0, y + RIJ_PX);
    lucht.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    lucht.addColorStop(1, 'rgba(40, 62, 74, 0.22)');
    stift.fillStyle = lucht;
    stift.fillRect(x, y, breed, RIJ_PX);
  }
  stift.fillStyle = STIJL;
  stift.fillRect(x, y, 2, RIJ_PX);
  // Tussen de verdiepingen loopt alleen een dunne donkere lijn.
  stift.fillRect(x, y, breed, LIJN_PX);
}

/** Klein vel met per vak één kleur; `null` blijft zwart. */
function perVak(vakken: readonly Vak[], kleur: (vak: Vak) => string | null): THREE.CanvasTexture {
  const kleiner = 4;
  return patroon([VEL_PX[0] / kleiner, VEL_PX[1] / kleiner], [...VEL_M], (stift) => {
    stift.fillStyle = '#000000';
    stift.fillRect(0, 0, VEL_PX[0], VEL_PX[1]);
    for (const vak of vakken) {
      const tint = kleur(vak);
      if (!tint) continue;
      stift.fillStyle = tint;
      stift.fillRect(vak.x / kleiner, vak.y / kleiner, vak.breed / kleiner, RIJ_PX / kleiner);
    }
  });
}

/**
 * De verdiepingen: glad spiegelend glas en matte donkergrijze panelen met een fijn reliëf, om en om. De verdeling is naar foto's van de
 * eigenaar. Hoe blauw of grijs het lijkt, komt uit de lucht die erin spiegelt.
 */
export function maakGevelstof(): THREE.MeshStandardMaterial {
  const vakken = verdeelGevel();
  const map = patroon([...VEL_PX], [...VEL_M], (stift) => vakken.forEach((vak) => tekenVak(stift, vak)));
  // Een paar kamers waar binnen licht brandt. Overdag valt dat weg tegen de zon.
  const emissiveMap = perVak(vakken, ({ licht }) => (licht ? '#f3ecdc' : null));
  const glans = perVak(vakken, ({ paneel }) => (paneel ? MATGLANS : GLASGLANS));
  glans.colorSpace = THREE.NoColorSpace;
  map.offset.y = emissiveMap.offset.y = glans.offset.y = -PATIO_Y / VEL_M[1];
  return new THREE.MeshStandardMaterial({
    map, emissiveMap, roughnessMap: glans, metalnessMap: glans, emissive: '#ffffff', emissiveIntensity: 0.06, envMapIntensity: 1.8,
    roughness: 1, metalness: 1, vertexColors: true, side: THREE.DoubleSide,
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

/** Onderkant van de overstek: glad en lichtbeige. */
export const maakOnderkant = () => new THREE.MeshStandardMaterial({
  map: patroon([128, 128], [3.6, 1.8], (stift) => {
    stift.fillStyle = '#efe6d8';
    stift.fillRect(0, 0, 128, 128);
  }),
  // Er valt geen zon op; het licht van de grond kaatst ertegen.
  emissive: '#efe6d8', emissiveIntensity: 0.12, roughness: 0.6,
});
