import * as THREE from 'three';
import { maakBouwsel, type Bouwsel, type Fietspunt } from '../../fiets/vorm/bouwsel';

/** Wat je in de hand draagt: een grote boodschappentas, of een papieren tas van een winkel. */
export const HANDTASSEN = ['boodschappentas', 'winkeltas'] as const;
export type Handtas = (typeof HANDTASSEN)[number];

interface Tasmaat {
  /** Breed langs de looprichting, hoog zonder hengsel, en diep. */
  breed: number;
  hoog: number;
  diep: number;
  hengsel: number;
  kleuren: readonly string[];
}
/** Een hengsel zit bovenaan op nul: daar is de hand. */
export const TASMAAT: Record<Handtas, Tasmaat> = {
  boodschappentas: { breed: 0.4, hoog: 0.33, diep: 0.17, hengsel: 0.19, kleuren: ['#2f5d8a', '#3f7a4a', '#a83a35', '#5b4a7a', '#c98a2e'] },
  winkeltas: { breed: 0.28, hoog: 0.32, diep: 0.1, hengsel: 0.13, kleuren: ['#b58d5c', '#e8e2d4', '#2b2c30', '#8a3f55', '#b58d5c'] },
};

/** Een zak met rechte hoeken; met `bol` zit er wat in en staan de zijkanten rond. */
function zak(b: Bouwsel, { breed, hoog, diep, hengsel }: Tasmaat, bol: number) {
  const vorm = new THREE.BoxGeometry(diep, hoog, breed, 1, 6, 6).toNonIndexed();
  const plek = vorm.getAttribute('position');
  for (let i = 0; i < plek.count; i++) {
    const [op, langs] = [plek.getY(i) / hoog, plek.getZ(i) / breed];
    // Onderin en in het midden het dikst, met een rechte bodem.
    const dik = 1 - bol * 0.45 + bol * Math.cos((op + 0.12) * 2.2) * Math.cos(langs * 2.4);
    plek.setXYZ(i, plek.getX(i) * dik, plek.getY(i) - hengsel - hoog / 2, plek.getZ(i) * (1 - bol * 0.18 * (op + 0.5)));
  }
  vorm.computeVertexNormals();
  b.vorm(vorm, 'lak');
}

const beide = (doe: (kant: -1 | 1) => void) => ([-1, 1] as const).forEach(doe);

const BOUW: Record<Handtas, (b: Bouwsel, maat: Tasmaat) => void> = {
  boodschappentas(b, maat) {
    const { breed, hoog, diep, hengsel } = maat;
    zak(b, maat, 0.35);
    beide((kant) => {
      const x = kant * diep * 0.42;
      const boog: Fietspunt[] = [
        [x, -hengsel - hoog * 0.5, -breed * 0.24], [x, -hengsel, -breed * 0.22], [kant * 0.008, -0.012, 0],
        [x, -hengsel, breed * 0.22], [x, -hengsel - hoog * 0.5, breed * 0.24],
      ];
      b.bocht(boog, 0.009, 'streep', 18, 6);
    });
    // Er steekt wat uit: een stokbrood en iets groens.
    b.buis([0.02, -hengsel - 0.05, breed * 0.2], [0.01, -hengsel + 0.13, breed * 0.3], 0.028, 'brood', 9, 0.022);
    b.bol([-0.02, -hengsel + 0.015, -breed * 0.22], [0.05, 0.05, 0.06], 'groen', 8);
  },
  winkeltas(b, maat) {
    const { breed, diep, hengsel } = maat;
    zak(b, maat, 0);
    b.doos([0, -hengsel + 0.004, 0], [diep * 0.8, 0.012, breed * 0.86], 'wit');
    beide((kant) => {
      const x = kant * diep * 0.4;
      const [voor, achter]: Fietspunt[] = [[kant * 0.006, -0.012, 0.02], [kant * 0.006, -0.012, -0.02]];
      b.bocht([[x, -hengsel, -breed * 0.2], achter!, voor!, [x, -hengsel, breed * 0.2]], 0.004, 'papier', 14, 5);
    });
  },
};

export function vormTas(soort: Handtas): THREE.BufferGeometry {
  const b = maakBouwsel();
  BOUW[soort](b, TASMAAT[soort]);
  // In de hand wijst de x-as van een ding naar voren.
  return b.klaar().rotateY(-Math.PI / 2);
}
