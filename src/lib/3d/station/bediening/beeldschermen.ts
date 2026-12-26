import * as THREE from 'three';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { schermmateriaal } from '../basis/bordenvel';
import { tekenvel, type Stift } from '../basis/tekenvel';

const [BREED, HOOG] = [256, 184];
const BLAUW = '#0b3b91';

const BEELDEN = {
  kies: { grond: '#eef3fb', regels: ['Kies je reis'], knoppen: ['Enkele reis', 'Retour'] },
  betaal: { grond: '#eef3fb', regels: ['Betalen', 'Houd je pas', 'bij de lezer'], knoppen: [] },
  drukt: { grond: '#eef3fb', regels: ['Even geduld', 'Je kaartje', 'komt eraan'], knoppen: [] },
  klaar: { grond: '#ffc917', regels: ['Klaar', 'Pak je kaartje'], knoppen: [] },
  goedeReis: { grond: '#1f9d55', regels: ['Goede reis'], knoppen: [] },
  totZiens: { grond: '#1f9d55', regels: ['Tot ziens'], knoppen: [] },
} as const;

export type Beeld = keyof typeof BEELDEN;
const NAMEN = Object.keys(BEELDEN) as Beeld[];

function teken(stift: Stift, naam: Beeld) {
  const { grond, regels, knoppen } = BEELDEN[naam];
  stift.fillStyle = grond;
  stift.fillRect(0, 0, BREED, HOOG);
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.fillStyle = grond === '#1f9d55' ? '#ffffff' : BLAUW;
  const begin = knoppen.length > 0 ? 34 : HOOG / 2 - (regels.length - 1) * 23;
  regels.forEach((regel, i) => {
    stift.font = `${i === 0 ? 700 : 500} ${i === 0 ? 36 : 30}px ${BORDLETTER}`;
    stift.fillText(regel, BREED / 2, begin + i * 46, BREED - 20);
  });
  knoppen.forEach((knop, i) => {
    stift.fillStyle = BLAUW;
    stift.fillRect(20, 66 + i * 56, BREED - 40, 46);
    stift.fillStyle = '#ffffff';
    stift.font = `600 28px ${BORDLETTER}`;
    stift.fillText(knop, BREED / 2, 90 + i * 56);
  });
}

/** Alle standen van de schermen op automaten en paaltjes, samen op één vel. */
export function maakBeeldschermen() {
  const map = new THREE.CanvasTexture(
    tekenvel(BREED * NAMEN.length, HOOG, (stift) =>
      NAMEN.forEach((naam, i) => {
        stift.save();
        stift.translate(i * BREED, 0);
        teken(stift, naam);
        stift.restore();
      }),
    ),
  );
  map.colorSpace = THREE.SRGBColorSpace;
  const materiaal = schermmateriaal(map, 0.7);
  /** Een scherm dat uit staat tot je een beeld kiest; met null gaat het weer uit. */
  return (breed: number, hoog: number) => {
    const vormen = NAMEN.map((_, i) => {
      const vorm = new THREE.PlaneGeometry(breed, hoog);
      const uv = vorm.getAttribute('uv');
      for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / NAMEN.length);
      return vorm;
    });
    const scherm = new THREE.Mesh(vormen[0], materiaal);
    scherm.visible = false;
    return {
      scherm,
      zet(beeld: Beeld | null) {
        scherm.visible = beeld !== null;
        if (beeld) scherm.geometry = vormen[NAMEN.indexOf(beeld)]!;
      },
    };
  };
}

export type Beeldschermen = ReturnType<typeof maakBeeldschermen>;
