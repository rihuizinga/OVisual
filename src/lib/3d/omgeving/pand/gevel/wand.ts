import type { Bouwer, Plek3, Verf } from '../bouwer';
import type { Kleur } from '../typen';
import { MATERIAAL } from '../typen';
import { RAND, RANDSTAP, type Muurvlak, type Pandvorm } from '../vlakken';

/** Een plek op de gevel: meters langs de muur, boven de straat en naar voren. */
export type Gevelplek = readonly [langs: number, hoog: number, uit: number];

const NIETS = [0.02, 0.02, 0.02] as const;
/** Een zijde zonder rand, ver weg; zie `vlakken.ts`. */
const GEEN_RAND = 60.02;

export const effen = (gebouw: number, kleur: Kleur, materiaal: keyof typeof MATERIAAL): Verf =>
  ({ gebouw, kleur, materiaal: MATERIAAL[materiaal], detail: [0, 0, 128, 8] });

/** Tekent op en voor één muur. `kant` is -1 als de bron de muur binnenstebuiten legde. */
export function maakWand(bouwer: Bouwer, m: Muurvlak, { grond }: Pick<Pandvorm, 'grond'>, kant: 1 | -1) {
  const [nx, nz] = [m.nx * kant, m.nz * kant];
  const naar = ([langs, hoog, uit]: Gevelplek): Plek3 => {
    const [t, d] = [m.van + langs, m.afstand + uit * kant];
    return [t * m.nz + d * m.nx, grond + hoog, -t * m.nx + d * m.nz];
  };
  const richting = (rechts: number, op: number, voor: number): Plek3 => [rechts * m.nz + voor * nx, op, -rechts * m.nx + voor * nz];
  /** Plat vierkant met zijn hoeken op volgorde rond; de voorkant volgt uit de richting. */
  function vlak(hoeken: readonly [Gevelplek, Gevelplek, Gevelplek, Gevelplek], voorkant: readonly [number, number, number], verf: Verf,
    breed = m.tot - m.van, goot = m.goot) {
    const punten = hoeken.map(naar);
    const normaal = richting(...voorkant);
    const [a, b, c] = [punten[0]!, punten[1]!, punten[2]!];
    const [u, v] = [b.map((w, i) => w - a[i]!), c.map((w, i) => w - a[i]!)];
    const draai = (u[1]! * v[2]! - u[2]! * v[1]!) * normaal[0] + (u[2]! * v[0]! - u[0]! * v[2]!) * normaal[1]
      + (u[0]! * v[1]! - u[1]! * v[0]!) * normaal[2];
    for (const i of draai > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      const [langs, hoog] = hoeken[i]!;
      bouwer.hoek(punten[i]!, normaal, [langs, hoog, breed, goot], NIETS, verf);
    }
  }
  /** Blok voor de gevel zonder achterkant; `onder` als je er van beneden tegenaan kijkt. */
  function blok([x0, y0, z0]: Gevelplek, [x1, y1, z1]: Gevelplek, verf: Verf, onder = false) {
    vlak([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], verf);
    vlak([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], verf);
    vlak([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0], verf);
    vlak([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], verf);
    if (onder) vlak([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], verf);
  }
  /** De hele muur tot aan de goot in één stuk, met de goot als bovenrand. */
  function muur(goot: number, verf: Verf) {
    const breed = m.tot - m.van;
    const hoeken = [[0, 0], [breed, 0], [breed, goot], [0, goot]] as const;
    for (const i of kant > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      const [langs, hoog] = hoeken[i]!;
      const totGoot = RAND.goot * RANDSTAP + 0.02 + goot - hoog;
      bouwer.hoek(naar([langs, hoog, 0]), [nx, 0, nz], [langs, hoog, breed, goot], [totGoot, GEEN_RAND, GEEN_RAND], verf);
    }
  }
  return { vlak, blok, muur, breed: m.tot - m.van };
}
export type Wand = ReturnType<typeof maakWand>;
