import { oppervlak } from '@/lib/wegen/grenzen';
import { brughoofden } from '../../../navigatie/vloeren/brughoofd';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import { buurtindex } from '../buurtindex';
import type { Rand } from '../randen';
import type { Driehoek } from '../snijUit';
import { PEILHOOGTE, type Gronddeel } from '../typen';
import { driehoeken, legrichting } from '../vormen';
import { ligtOp } from './zoekGrond';

/** Zover steekt een brughoofd over de straat erachter; daar hoort geen band meer. */
const LAS_M = 0.3;

/** De muur langs een kade staat op de kaart als een smalle strook van steen. */
export const isMuur = ({ soort, peil }: Gronddeel) => soort === 'stoeprand' && peil === 'hoog';

/**
 * Op de kaart ligt de kademuur tussen een brug en de straat, een stoeprand hoger dan allebei. In het echt loopt het wegdek eroverheen.
 * Geeft de stukken wegdek die daar horen, op dezelfde plek als de loopvloer.
 */
export function zoekBrughoofden(delen: readonly Gronddeel[]): Gronddeel[] {
  const vraag = (kies: (deel: Gronddeel) => boolean) => {
    const gekozen = delen.filter(kies);
    return (x: number, z: number) => gekozen.some(({ ringen }) => ligtOp([x, z], ringen));
  };
  return delen.filter(({ brug, peil }) => brug && peil === 'laag').flatMap((brug) => {
    const [xs, zs] = [brug.ringen[0]!.map(([x]) => x), brug.ringen[0]!.map(([, z]) => z)];
    const midden: Punt = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
    const ver = Math.hypot(Math.max(...xs) - midden[0], Math.max(...zs) - midden[1]) + 5;
    // Alleen wat bij deze brug ligt: een stad heeft duizenden stukken.
    const dichtbij = (deel: Gronddeel) => {
      const [dx, dz] = [deel.ringen[0]!.map(([x]) => x - midden[0]), deel.ringen[0]!.map(([, z]) => z - midden[1])];
      return Math.min(...dx) < ver && Math.max(...dx) > -ver && Math.min(...dz) < ver && Math.max(...dz) > -ver;
    };
    const [opMuur, opWater] = [vraag((deel) => isMuur(deel) && dichtbij(deel)), vraag((deel) => deel.peil === 'water' && dichtbij(deel))];
    return brughoofden(brug.ringen[0]!, opMuur, opWater)
      .map((ring) => ({ ...brug, elders: undefined, ringen: [ring], richting: brug.richting ?? legrichting(brug.ringen[0]!) }));
  });
}

/** Knipt van een rand af wat binnen een bolle vorm ligt. */
function buiten(rand: Rand, vlak: Driehoek): Rand[] {
  const { a, b } = rand;
  const kant = Math.sign(oppervlak(vlak));
  let [van, tot] = [0, 1];
  vlak.forEach((p, i) => {
    const q = vlak[(i + 1) % 3]!;
    const diep = ([x, z]: Punt) => kant * ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]));
    const [da, db] = [diep(a), diep(b)];
    if (da < 0 && db < 0) [van, tot] = [1, 0];
    else if (da < 0) van = Math.max(van, da / (da - db));
    else if (db < 0) tot = Math.min(tot, da / (da - db));
  });
  if (tot - van < 1e-6) return [rand];
  const op = (t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const over = [{ ...rand, b: op(van) }, { ...rand, a: op(tot) }];
  return over.filter((stuk) => Math.hypot(stuk.b[0] - stuk.a[0], stuk.b[1] - stuk.a[1]) > 0.01);
}

/** Zo ver naast een rand kijken we wat daar ligt: verder dan de kaart en de meting van de muur kunnen schelen. */
const NAAST_M = 0.2;

/** Banden rond een brughoofd: langs de muur opzij, en waar het op een stoep uitkomt in plaats van op de rijbaan. */
function bandenRond({ ringen: [ring = []] }: Gronddeel, hoog: readonly Gronddeel[]): Rand[] {
  const half = ring.length / 2;
  // Zonder het stuk dat over de straat ligt.
  const buitenkant = ring.slice(half).map(([x, z], i): Punt => {
    const [bx, bz] = ring[half - 1 - i]!;
    const deel = Math.max(0, 1 - LAS_M / Math.hypot(x - bx, z - bz));
    return [bx + (x - bx) * deel, bz + (z - bz) * deel];
  });
  const kern = [...ring.slice(0, half), ...buitenkant];
  return kern.flatMap((p, i): Rand[] => {
    if (i < half - 1) return [];
    const opzij = i === half - 1 || i === kern.length - 1;
    const q = kern[(i + 1) % kern.length]!;
    const lang = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // De hoge kant hoort rechts van de looprichting.
    return [[p, q], [q, p]].flatMap(([a, b]): Rand[] => {
      const [nx, nz] = [-(b![1] - a![1]) / lang, (b![0] - a![0]) / lang];
      const naast: Punt = [(p[0] + q[0]) / 2 + nx * NAAST_M, (p[1] + q[1]) / 2 + nz * NAAST_M];
      const ligtHoog = !ligtIn(naast, kern) && hoog.some((deel) => isMuur(deel) === opzij && ligtOp(naast, deel.ringen));
      return ligtHoog ? [{ a: a!, b: b!, laag: 'laag', onder: PEILHOOGTE.laag }] : [];
    });
  });
}

/** Geen stoeprand dwars over een brughoofd, wel een band eromheen waar de muur of de stoep doorloopt. */
export function randenLangsBrug(randen: readonly Rand[], hoofden: readonly Gronddeel[], delen: readonly Gronddeel[]): Rand[] {
  if (hoofden.length === 0) return [...randen];
  // Een driehoek zonder oppervlak heeft geen binnenkant.
  const vlakken = hoofden.flatMap(({ ringen }) => driehoeken(ringen)).filter((vlak) => Math.abs(oppervlak(vlak)) > 1e-5);
  const zoek = buurtindex(vlakken, vlak => vlak);
  const over = randen.flatMap((rand) => {
    if (rand.laag === 'water') return [rand];
    const { a, b } = rand;
    // Het hele lijnstuk past in deze cirkel, ook als het precies op een hoek eindigt.
    const bij = zoek([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 + 0.001);
    return bij.reduce<Rand[]>((stukken, vlak) => stukken.flatMap((stuk) => buiten(stuk, vlak)), [rand]);
  });
  const hoog = delen.filter(({ peil }) => peil === 'hoog');
  return [...over, ...hoofden.flatMap((hoofd) => bandenRond(hoofd, hoog))];
}
