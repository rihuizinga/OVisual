import type { Vloer, Vloersoort } from '../../wereld/typen';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';

export type Punt3 = readonly [x: number, y: number, z: number];

const STAP_M = 1;
const RECHT_M = 0.12;

const afstand = (a: Punt3, b: Punt3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export const tussen = (a: Punt3, b: Punt3, t: number): Punt3 =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Extra punten, zodat nooit meer dan een meter ongezien blijft. */
export function verdicht(lijn: readonly Punt3[]): Punt3[] {
  return lijn.flatMap((punt, i): Punt3[] => {
    if (i === 0) return [punt];
    const vorige = lijn[i - 1]!;
    const delen = Math.max(1, Math.ceil(afstand(vorige, punt) / STAP_M));
    return Array.from({ length: delen }, (_, j): Punt3 => {
      const t = (j + 1) / delen;
      return j === delen - 1 ? punt : tussen(vorige, punt, t);
    });
  });
}

/** Laat punten weg die op een rechte lijn met gelijke helling liggen. */
function vereenvoudig(lijn: readonly Punt3[]): Punt3[] {
  const [a, b] = [lijn[0]!, lijn.at(-1)!];
  if (lijn.length < 3) return [...lijn];
  const lengte = afstand(a, b) || 1;
  let [verst, ver] = [0, RECHT_M];
  lijn.forEach((p, i) => {
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[2] - a[2]) * (b[2] - a[2])) / lengte ** 2));
    const naast = Math.max(afstand(p, [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t]), Math.abs(a[1] + (b[1] - a[1]) * t - p[1]));
    // Het laatste punt nooit: een wenteltrap eindigt soms precies boven zijn begin, en dan bleef de lijn even lang.
    if (i < lijn.length - 1 && naast > ver) [verst, ver] = [i, naast];
  });
  return verst === 0 ? [a, b] : [...vereenvoudig(lijn.slice(0, verst + 1)).slice(0, -1), ...vereenvoudig(lijn.slice(verst))];
}

/** Vlak om een lijnstuk, eventueel iets langer aan beide kanten. */
export function vlakOm(a: Punt3, b: Punt3, half: number, voor = 0, na = 0): Punt[] {
  const lengte = afstand(a, b) || 1;
  const [rx, rz] = [(b[0] - a[0]) / lengte, (b[2] - a[2]) / lengte];
  const plek = (langs: number, opzij: number): Punt => [a[0] + rx * langs - rz * opzij, a[2] + rz * langs + rx * opzij];
  return [plek(-voor, -half), plek(lengte + na, -half), plek(lengte + na, half), plek(-voor, half)];
}

/** Hoogte langs een lijnstuk; voorbij de uiteinden loopt de vloer vlak door. */
export function hellendeHoogte(a: Punt3, b: Punt3): Vloer['hoogte'] {
  if (Math.abs(a[1] - b[1]) < 1e-6) return () => a[1];
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const lengte2 = dx * dx + dz * dz || 1;
  return (x, z) => a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / lengte2));
}

export interface Strook {
  id: string;
  soort: Vloersoort;
  breedte: number;
  /** Zoveel loopt een stuk door voorbij een knik of kruising, zodat hoeken dicht zijn. */
  overlap: number;
  /** Of iemand op deze plek een trein in de weg staat. */
  verboden: (x: number, z: number, y: number) => boolean;
}

/** Punten over de hele breedte van de strook, bij een punt van de lijn. */
function dwars(lijn: readonly Punt3[], i: number, half: number): Punt[] {
  const [a, b] = [lijn[Math.max(0, i - 1)]!, lijn[Math.min(lijn.length - 1, i + 1)]!];
  const lengte = afstand(a, b) || 1;
  const [nx, nz] = [-(b[2] - a[2]) / lengte, (b[0] - a[0]) / lengte];
  const [x, , z] = lijn[i]!;
  return [-1, -0.5, 0, 0.5, 1].map((deel): Punt => [x + nx * half * deel, z + nz * half * deel]);
}

/** Een stuk van een strook, met de helling die er echt in zit. */
interface Stuk { vlak: Punt[]; van: Punt3; tot: Punt3 }

/** Helt dit stuk precies op deze plek? In het vlakke uiteinde niet. */
function helt({ van: [ax, ay, az], tot: [bx, by, bz] }: Stuk, x: number, z: number): boolean {
  if (Math.abs(by - ay) < 1e-6) return false;
  const [dx, dz] = [bx - ax, bz - az];
  const langs = (x - ax) * dx + (z - az) * dz;
  return langs > 0 && langs < dx * dx + dz * dz;
}

/**
 * Stukken lopen aan hun uiteinde vlak door en steken daar in het volgende stuk. Op die plek geldt het stuk dat echt helt,
 * anders staat er een drempel waar niemand overheen komt.
 */
function zonderDrempel(vloer: Vloer, eigen: Stuk, stukken: readonly Stuk[]): Vloer {
  const buren = stukken.filter((stuk) => stuk !== eigen && raken(stuk.vlak, eigen.vlak) && Math.abs(stuk.van[1] - stuk.tot[1]) > 1e-6);
  if (buren.length === 0) return vloer;
  const hoogte = (x: number, z: number) => {
    if (helt(eigen, x, z)) return vloer.hoogte(x, z);
    const ander = buren.find((stuk) => helt(stuk, x, z) && ligtIn([x, z], stuk.vlak));
    return ander ? hellendeHoogte(ander.van, ander.tot)(x, z) : vloer.hoogte(x, z);
  };
  return { ...vloer, hoogte };
}

const raken = (a: readonly Punt[], b: readonly Punt[]) => [0, 1].every((as) => {
  const [p, q] = [a.map((punt) => punt[as]!), b.map((punt) => punt[as]!)];
  return Math.max(...p) >= Math.min(...q) && Math.max(...q) >= Math.min(...p);
});

/** Vloeren langs een lijn. Stukken waar een trein langskomt vallen weg; de rest blijft staan. */
export function maakStroken(lijn: readonly Punt3[], { id, soort, breedte, overlap, verboden }: Strook): Vloer[] {
  const half = breedte / 2;
  const punten = verdicht(lijn);
  const goed = punten.map(([, y], i) => !dwars(punten, i, half).some(([x, z]) => verboden(x, z, y)));
  const reeksen: Punt3[][] = [];
  punten.forEach((punt, i) => {
    if (!goed[i]) return;
    if (i > 0 && goed[i - 1]) reeksen.at(-1)!.push(punt);
    else reeksen.push([punt]);
  });
  const isVrij = (vlak: Punt[], hoogte: Vloer['hoogte']) => vlak.every(([x, z]) => !verboden(x, z, hoogte(x, z)));
  const stukken: Stuk[] = [];
  const vloeren = reeksen.filter((reeks) => reeks.length > 1).flatMap((reeks, r) => {
    const knikken = vereenvoudig(reeks);
    return knikken.slice(1).map((b, i): Vloer => {
      const a = knikken[i]!;
      const hoogte = hellendeHoogte(a, b);
      const lang = vlakOm(a, b, half, overlap, overlap);
      const vlak = isVrij(lang, hoogte) ? lang : vlakOm(a, b, half);
      stukken.push({ vlak, van: a, tot: b });
      return { id: `${id}:${r}.${i}`, soort, vlak, hoogte };
    });
  });
  // De treden van een trap rekenen met de trap zelf.
  return soort === 'trap' ? vloeren : vloeren.map((vloer, i) => zonderDrempel(vloer, stukken[i]!, stukken));
}
