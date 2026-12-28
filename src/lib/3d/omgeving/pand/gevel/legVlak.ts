import type { Tegelvorm } from '../typen';

/**
 * De bron knipt een rechte voorgevel vaak in twee stukken die een halve meter verspringen. Dan heeft elk stuk zijn eigen, te smalle
 * raamverdeling. Van een huis waarvan we de voorkant kennen, leggen we die stukken in één vlak.
 */

/** Zoveel mag een stuk verspringen, en zo scheef mag het staan. Een grotere sprong is een echte uitbouw. */
const [SPRONG_M, RECHT] = [0.9, 0.96];
const GRENS_M = 0.02;
/** Een stuk dat naar voren sprong had een lagere dakrand. Zoveel mag die schelen om hem gelijk te leggen met de rest. */
const DAKRAND_M = 1.2;

interface Stuk {
  hoeken: readonly number[];
  nx: number;
  nz: number;
  diep: number;
  groot: number;
}

const kolom = (x: number, z: number) => `${Math.round(x * 20)},${Math.round(z * 20)}`;

/** De staande driehoeken die naar de straat kijken. */
function zoekStukken({ plek, index }: Pick<Tegelvorm, 'plek' | 'index'>, driehoeken: readonly number[], x: number, z: number): Stuk[] {
  return driehoeken.flatMap((d) => {
    const hoeken = [index[d]! * 3, index[d + 1]! * 3, index[d + 2]! * 3];
    const [a, b, c] = hoeken as [number, number, number];
    const [ux, uy, uz] = [plek[b]! - plek[a]!, plek[b + 1]! - plek[a + 1]!, plek[b + 2]! - plek[a + 2]!];
    const [vx, vy, vz] = [plek[c]! - plek[a]!, plek[c + 1]! - plek[a + 1]!, plek[c + 2]! - plek[a + 2]!];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const [plat, lengte] = [Math.hypot(nx, nz), Math.hypot(nx, ny, nz)];
    const mee = nx * x + nz * z;
    if (lengte < 1e-3 || Math.abs(ny) > 0.05 * lengte || Math.abs(mee) < RECHT * plat) return [];
    const kant = Math.sign(mee) / plat;
    const [rx, rz] = [nx * kant, nz * kant];
    return [{ hoeken, nx: rx, nz: rz, diep: plek[a]! * rx + plek[a + 2]! * rz, groot: lengte / 2 }];
  });
}

/** Legt verspringende stukken van de voorgevel gelijk met het grootste stuk vooraan. Geeft terug of er iets veranderd is. */
export function legVoorgevelVlak(tegel: Pick<Tegelvorm, 'plek' | 'index'>, driehoeken: readonly number[], voor: number): boolean {
  const { plek, index } = tegel;
  const hoek = (voor * Math.PI) / 180;
  const [x, z] = [Math.sin(hoek), Math.cos(hoek)];
  const stukken = zoekStukken(tegel, driehoeken, x, z);
  if (stukken.length === 0) return false;
  const voorste = Math.max(...stukken.map(({ hoeken }) => plek[hoeken[0]!]! * x + plek[hoeken[0]! + 2]! * z));
  const vooraan = stukken.filter(({ hoeken }) => voorste - (plek[hoeken[0]!]! * x + plek[hoeken[0]! + 2]! * z) < SPRONG_M * 2);
  const { nx, nz, diep, hoeken: grootste } = vooraan.reduce((a, b) => (b.groot > a.groot ? b : a));
  const dakrand = Math.max(...grootste.map((p) => plek[p + 1]!));
  const naast = (p: number) => plek[p]! * nx + plek[p + 2]! * nz - diep;
  const mee = new Set<string>();
  for (const { hoeken } of vooraan) {
    if (hoeken.some((p) => Math.abs(naast(p)) > SPRONG_M)) continue;
    for (const p of hoeken) if (Math.abs(naast(p)) > GRENS_M) mee.add(kolom(plek[p]!, plek[p + 2]!));
  }
  if (mee.size === 0) return false;
  for (const i of new Set(driehoeken.flatMap((d) => [index[d]! * 3, index[d + 1]! * 3, index[d + 2]! * 3]))) {
    if (!mee.has(kolom(plek[i]!, plek[i + 2]!))) continue;
    const uit = naast(i);
    plek[i] = plek[i]! - uit * nx;
    plek[i + 2] = plek[i + 2]! - uit * nz;
    // Anders steekt het dak op die plek als een punt onder de goot uit.
    if (Math.abs(plek[i + 1]! - dakrand) < DAKRAND_M) plek[i + 1] = dakrand;
  }
  return true;
}
