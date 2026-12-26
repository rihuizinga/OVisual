import * as THREE from 'three';

/** Tekent een herhalend patroon, zodat er geen losse afbeeldingen nodig zijn. */
function patroon(maat: number, meters: number, teken: (stift: CanvasRenderingContext2D) => void): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = maat;
  teken(canvas.getContext('2d')!);
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.wrapS = textuur.wrapT = THREE.RepeatWrapping;
  textuur.repeat.set(1 / meters, 1 / meters);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 8;
  return textuur;
}

function spikkel(stift: CanvasRenderingContext2D, maat: number, aantal: number, grijs: [number, number], korrel: number) {
  for (let i = 0; i < aantal; i++) {
    const g = Math.round(grijs[0] + Math.random() * (grijs[1] - grijs[0]));
    stift.fillStyle = `rgb(${g}, ${g - 3}, ${g - 8})`;
    stift.fillRect(Math.random() * maat, Math.random() * maat, korrel, korrel);
  }
}

export function maakMaterialen() {
  const tegels = patroon(256, 1.8, (stift) => {
    stift.fillStyle = '#a5a5a1';
    stift.fillRect(0, 0, 256, 256);
    spikkel(stift, 256, 5000, [150, 178], 2);
    stift.strokeStyle = '#8a8a86';
    stift.lineWidth = 1.5;
    for (let i = 0; i <= 6; i++) {
      const lijn = (i * 256) / 6;
      stift.strokeRect(lijn, -5, 0.1, 270);
      stift.strokeRect(-5, lijn, 270, 0.1);
    }
  });
  const grind = patroon(256, 2, (stift) => {
    stift.fillStyle = '#6f675e';
    stift.fillRect(0, 0, 256, 256);
    spikkel(stift, 256, 5000, [70, 150], 5);
  });
  const standaard = (opties: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(opties);
  return {
    perron: [standaard({ map: tegels, roughness: 0.42 }), standaard({ color: '#77756f', roughness: 0.95 })],
    grind: standaard({ map: grind, roughness: 1 }),
    rail: standaard({ color: '#8d8a86', roughness: 0.35, metalness: 0.8 }),
    biels: standaard({ color: '#8b877e', roughness: 0.95 }),
    rand: standaard({ color: '#f4f4ee', roughness: 0.7 }),
    kap: standaard({
      color: '#dfe5ea', roughness: 0.25, metalness: 0.2,
      transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false,
    }),
    paal: standaard({ color: '#5d6469', roughness: 0.5, metalness: 0.6 }),
    trap: standaard({ color: '#3a3d42', roughness: 0.9 }),
    trede: standaard({ color: '#a9a9a4', roughness: 0.8 }),
    neus: standaard({ color: '#ffc917', roughness: 0.6 }),
    schacht: standaard({ color: '#4a4d52', roughness: 0.9, side: THREE.BackSide }),
    onzichtbaar: standaard({ visible: false }),
    lamp: standaard({ color: '#fff1d0', emissive: '#ffd79a', emissiveIntensity: 3, userData: { gloed: 3 } }),
    hek: standaard({ color: '#bcd3dd', roughness: 0.1, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
  };
}

export type Materialen = ReturnType<typeof maakMaterialen>;

/** Effen, lichte perrons en sporen voor de kaart; anders de echte tegels en het grind. */
export function zetKaartkleuren({ perron, grind, biels }: Materialen, alsKaart: boolean) {
  const delen = [[perron[0]!, '#fbfaff'], [perron[1]!, '#b3aece'], [grind, '#c9c4dc'], [biels, '#a59fbd']] as const;
  for (const [materiaal, kaartkleur] of delen) {
    materiaal.userData.echt ??= { map: materiaal.map, kleur: materiaal.color.clone() };
    const { map, kleur } = materiaal.userData.echt as { map: THREE.Texture | null; kleur: THREE.Color };
    materiaal.map = alsKaart ? null : map;
    materiaal.color.set(alsKaart ? kaartkleur : kleur);
    materiaal.needsUpdate = true;
  }
}

const BORDEN = {
  gewoon: { vlak: '#003082', tekst: '#ffffff', hoogte: 1.3 },
  eigen: { vlak: '#ffc917', tekst: '#003082', hoogte: 2.6 },
  /** Even groot op het scherm, hoe ver je ook kijkt. */
  route: { vlak: '#ffc917', tekst: '#003082', hoogte: 0.055 },
};

/** Bord dat altijd naar de kijker wijst; belangrijke borden schijnen overal doorheen. */
export function maakBord(tekst: string, soort: keyof typeof BORDEN): THREE.Sprite {
  const { vlak, tekst: kleur, hoogte } = BORDEN[soort];
  const canvas = document.createElement('canvas');
  const stift = canvas.getContext('2d')!;
  const letter = '700 84px system-ui, sans-serif';
  canvas.height = 128;
  stift.font = letter;
  canvas.width = Math.max(128, Math.ceil(stift.measureText(tekst).width) + 48);
  stift.fillStyle = vlak;
  stift.beginPath();
  stift.roundRect(3, 3, canvas.width - 6, 122, 16);
  stift.fill();
  stift.fillStyle = kleur;
  stift.font = letter;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.fillText(tekst, canvas.width / 2, 70);
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.colorSpace = THREE.SRGBColorSpace;
  const bovenop = soort !== 'gewoon';
  const bord = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: textuur, depthTest: !bovenop, toneMapped: false, fog: false, sizeAttenuation: soort !== 'route' }),
  );
  bord.scale.set((hoogte * canvas.width) / canvas.height, hoogte, 1);
  bord.renderOrder = soort === 'route' ? 14 : bovenop ? 12 : 0;
  return bord;
}
