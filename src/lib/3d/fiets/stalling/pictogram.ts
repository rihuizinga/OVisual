import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Bouwsel, Stof } from '../vorm/bouwsel';

/** Lijnen op de vloer: naar rechts en naar voren, in een vak van ongeveer één bij één. */
type Lijnen = readonly (readonly Punt[])[];
const rondje = (x: number, y: number, straal: number, delen = 12): Punt[] =>
  Array.from({ length: delen + 1 }, (_, i) => (i * 2 * Math.PI) / delen).map(
    (hoek) => [x + Math.cos(hoek) * straal, y + Math.sin(hoek) * straal],
  );

const LOPER: Lijnen = [
  [[0, 0.42], [0.02, 0], [0.2, -0.26], [0.16, -0.5]], [[0.02, 0], [-0.14, -0.24], [-0.3, -0.42]], [[0, 0.36], [-0.2, 0.2], [-0.24, 0.02]],
  [[0, 0.36], [0.2, 0.22], [0.3, 0.1]],
];
const FIETSER: Lijnen = [
  rondje(-0.36, -0.3, 0.2), rondje(0.36, -0.3, 0.2), [[-0.36, -0.3], [-0.1, 0], [0.22, -0.02], [0.02, -0.3], [-0.36, -0.3]],
  [[0.36, -0.3], [0.2, 0.08]], [[-0.1, 0.04], [0.04, 0.36], [0.24, 0.1]], [[-0.1, 0.04], [0.1, -0.06], [0.02, -0.3]],
];
const HOOFD = { loper: [0.02, 0.58], fietser: [0.12, 0.52] } as const satisfies Record<string, Punt>;
const [DIK, TUSSEN_M] = [0.065, 3.4];

interface Plek {
  x: number;
  z: number;
  /** Richting van boven in het teken, als stap in x en z. */
  op: Punt;
  maat: number;
  y: number;
}

/** Eén teken als plat verfvlak op de vloer. */
export function legTeken(b: Bouwsel, soort: 'loper' | 'fietser', { x, z, op: [ox, oz], maat, y }: Plek, stof: Stof) {
  const naar = ([rechts, voor]: Punt) => [x + (ox * voor - oz * rechts) * maat, y, z + (oz * voor + ox * rechts) * maat];
  const plekken: number[] = [];
  const driehoek = (...punten: Punt[]) => punten.forEach((punt) => plekken.push(...naar(punt)));
  for (const lijn of soort === 'loper' ? LOPER : FIETSER) lijn.slice(1).forEach((tot, i) => {
    const van = lijn[i]!;
    const [dx, dy] = [tot[0] - van[0], tot[1] - van[1]];
    const lang = Math.hypot(dx, dy);
    const [nx, ny, ex, ey] = [(-dy / lang) * (DIK / 2), (dx / lang) * (DIK / 2), (dx / lang) * (DIK / 3), (dy / lang) * (DIK / 3)];
    const hoeken: [Punt, Punt, Punt, Punt] = [
      [van[0] - nx - ex, van[1] - ny - ey], [tot[0] - nx + ex, tot[1] - ny + ey],
      [tot[0] + nx + ex, tot[1] + ny + ey], [van[0] + nx - ex, van[1] + ny - ey],
    ];
    driehoek(hoeken[0], hoeken[2], hoeken[1], hoeken[0], hoeken[3], hoeken[2]);
  });
  const [hx, hy] = HOOFD[soort];
  const hoofd = rondje(hx, hy, 0.085, 8);
  for (let i = 1; i < hoofd.length; i++) driehoek(HOOFD[soort], hoofd[i]!, hoofd[i - 1]!);
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.computeVertexNormals();
  b.vorm(vorm, stof);
}

/** Lopers en fietsers om en om langs een gesloten lijn, met hun hoofd in de looprichting. */
export function legPictogrammen(b: Bouwsel, lijn: readonly Punt[]) {
  let [weg, aantal] = [TUSSEN_M / 2, 0];
  lijn.forEach((van, i) => {
    const tot = lijn[(i + 1) % lijn.length]!;
    const lang = Math.hypot(tot[0] - van[0], tot[1] - van[1]);
    weg += lang;
    if (weg < TUSSEN_M || !lang) return;
    weg = 0;
    const op: Punt = [(tot[0] - van[0]) / lang, (tot[1] - van[1]) / lang];
    legTeken(b, aantal++ % 2 ? 'fietser' : 'loper', { x: van[0], z: van[1], op, maat: 0.85, y: 0.005 }, 'oranje');
  });
}
