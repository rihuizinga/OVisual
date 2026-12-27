import type { Punt } from '../../spoor/spoorpad';

type Vraag = (x: number, z: number) => boolean;

/** Een kademuur is op de kaart hoogstens zo breed. */
export const MUUR_M = 4;
/** In zulke stukjes bekijken we de rand van een brug. */
const STUK_M = 0.5;
const TAST_M = 0.1;
/** Zover ligt het over de straat erachter, zodat er geen kier is. */
const LAS_M = 0.3;

/** Hoe breed de kademuur is die hier tegen de brug ligt; 0 als er geen muur ligt of erachter water komt. */
function muurbreedte([x, z]: Punt, [nx, nz]: Punt, opMuur: Vraag, opWater: Vraag): number {
  for (let ver = TAST_M; ver < MUUR_M; ver += TAST_M) {
    const [px, pz] = [x + nx * ver, z + nz * ver];
    if (opWater(px, pz)) return 0;
    if (!opMuur(px, pz)) return ver > 2 * TAST_M ? ver : 0;
  }
  return 0;
}

/**
 * Op de kaart houdt een brug op bij de kademuur, en ligt die muur tussen de brug en de straat. In het echt loopt het
 * wegdek eroverheen. Geeft de stukken vloer die daar horen; nooit boven water.
 */
export function brughoofden(ring: readonly Punt[], opMuur: Vraag, opWater: Vraag): Punt[][] {
  const kant = Math.sign(ring.reduce((som, [x, z], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length]!;
    return som + x * bz - bx * z;
  }, 0));
  return ring.flatMap(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length]!;
    const lang = Math.hypot(bx - ax, bz - az);
    if (lang < TAST_M) return [];
    const buiten: Punt = [(kant * (bz - az)) / lang, (-kant * (bx - ax)) / lang];
    const aantal = Math.ceil(lang / STUK_M);
    const uit: Punt[][] = [];
    let [binnenkant, buitenkant]: [Punt[], Punt[]] = [[], []];
    for (let n = 0; n <= aantal + 1; n++) {
      const plek: Punt = [ax + ((bx - ax) * n) / aantal, az + ((bz - az) * n) / aantal];
      const breed = n > aantal ? 0 : muurbreedte(plek, buiten, opMuur, opWater);
      if (breed > 0) {
        binnenkant.push([plek[0] - buiten[0] * TAST_M, plek[1] - buiten[1] * TAST_M]);
        buitenkant.push([plek[0] + buiten[0] * (breed + LAS_M), plek[1] + buiten[1] * (breed + LAS_M)]);
        continue;
      }
      if (binnenkant.length > 1) uit.push([...binnenkant, ...buitenkant.reverse()]);
      [binnenkant, buitenkant] = [[], []];
    }
    return uit;
  });
}
