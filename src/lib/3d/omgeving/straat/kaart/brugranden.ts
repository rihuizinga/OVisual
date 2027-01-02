import type { Punt } from '../../../spoor/spoorpad';
import { verzamel, voltooi, type Werk } from '../../../navigatie/werk';
import { hoogteVan, type Gronddeel } from '../typen';
import { vereenvoudig } from './vereenvoudig';
import type { Zoeker } from './zoekGrond';

/** Zijkant van een brug, van oever tot oever. Het water ligt rechts als je van `a` naar `b` kijkt. */
export interface Brugrand {
  a: Punt;
  b: Punt;
  /** Hoogte van het water eronder. */
  water: number;
}

const STAP_M = 0.4;
const FIJN_M = 0.05;
/** Zo ver naast de brug kijken we of daar water is. */
const NAAST_M = 0.5;
/** Ligt hier al brug, dan is dit een naad tussen twee stukken van dezelfde brug, zoals de stenen rand naast het wegdek. */
const TEGENAAN_M = 0.1;
/** Kortere stukken zijn hoeken van het brugdek. */
const KORTST_M = 2.5;
/** Een brug met een ronde rand staat op de kaart als een rij korte stukjes. Tot deze afwijking maken we er één rechte van. */
const ROND_M = 0.25;
/** Korter dan dit vergeten we de knik tussen twee stukjes. */
const AANSLUIT_M = 0.6;

type Nat = Brugrand & { kant: number };

/** Het langste stuk van deze zijde waar naast de brug water ligt, en geen ander stuk brug. */
function boven([ax, az]: Punt, [bx, bz]: Punt, zoek: Zoeker): Nat | null {
  const lengte = Math.hypot(bx - ax, bz - az);
  const [rx, rz] = [(bx - ax) / lengte, (bz - az) / lengte];
  const naast = (s: number, opzij: number) => zoek([ax + rx * s - rz * opzij, az + rz * s + rx * opzij]);
  const open = (s: number, kant: number) => naast(s, kant * NAAST_M)?.peil === 'water' && !naast(s, kant * TEGENAAN_M)?.brug;
  /** De oever ligt binnen één stap; op een smalle brug scheelt dat een halve meter. */
  function totOever(s: number, kant: number, heen: 1 | -1): number {
    let uit = s;
    for (let ver = FIJN_M; ver <= STAP_M && open(s + heen * ver, kant); ver += FIJN_M) uit = s + heen * ver;
    return Math.min(lengte, Math.max(0, uit));
  }
  const stap = Math.min(STAP_M, lengte);
  for (const kant of [1, -1]) {
    let [van, tot, water]: [number | null, number, number] = [null, 0, 0];
    for (let s = stap / 2; s < lengte; s += stap) {
      const deel = naast(s, kant * NAAST_M);
      if (!open(s, kant)) continue;
      water = Math.min(water, hoogteVan(deel!));
      van ??= s;
      tot = s;
    }
    if (van !== null) [van, tot] = [totOever(van, kant, -1), totOever(tot, kant, 1)];
    if (van !== null) return { a: [ax + rx * van, az + rz * van], b: [ax + rx * tot, az + rz * tot], water, kant };
  }
  return null;
}

const richting = ({ a, b }: Brugrand): Punt => {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
};

/** Loopt de rand hier gewoon door, zonder scherpe hoek? */
function sluitAan(een: Nat, ander: Nat): boolean {
  const [p, q] = [richting(een), richting(ander)];
  const dichtbij = Math.hypot(ander.a[0] - een.b[0], ander.a[1] - een.b[1]) < AANSLUIT_M;
  return een.kant === ander.kant && dichtbij && p[0] * q[0] + p[1] * q[1] > 0.7;
}

/** Voegt opeenvolgende natte zijden van een brug samen tot rechte stukken. */
function rijg(zijden: readonly Nat[]): Brugrand[] {
  const rijen: Nat[][] = [];
  for (const zijde of zijden) {
    const rij = rijen.at(-1);
    if (rij && sluitAan(rij.at(-1)!, zijde)) rij.push(zijde);
    else rijen.push([zijde]);
  }
  // Een ring begint op een willekeurig punt; dat kan midden in een zijkant zijn.
  if (rijen.length > 1 && sluitAan(rijen.at(-1)!.at(-1)!, rijen[0]![0]!)) rijen[0] = [...rijen.pop()!, ...rijen[0]!];
  return rijen.flatMap((rij) => {
    const lang = rij.reduce((som, { a, b }) => som + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);
    if (lang < KORTST_M) return [];
    const punten = vereenvoudig([rij[0]!.a, ...rij.map(({ b }) => b)], ROND_M);
    const water = Math.min(...rij.map((zijde) => zijde.water));
    return punten.slice(1).map((punt, i): Brugrand =>
      (rij[0]!.kant > 0 ? { a: punten[i]!, b: punt, water } : { a: punt, b: punten[i]!, water }));
  });
}

/** Smaller dan dit blijft er tussen twee rijen fietsen te weinig over om langs te lopen. */
const RUIM_M = 3.5;

/** Hoe ver de overkant van dezelfde brug is; null als die er niet is. */
export function brugbreedte({ a, b }: Brugrand, randen: readonly Brugrand[]): number | null {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [rx, rz] = richting({ a, b, water: 0 });
  const breedtes = randen.flatMap((over) => {
    const midden: Punt = [(over.a[0] + over.b[0]) / 2 - a[0], (over.a[1] + over.b[1]) / 2 - a[1]];
    const [langs, dwars] = [midden[0] * rx + midden[1] * rz, midden[0] * rz - midden[1] * rx];
    // Het water ligt rechts; de overkant van dezelfde brug ligt dus links, en loopt de andere kant op.
    const [ox, oz] = richting(over);
    return langs > 0 && langs < lengte && dwars > 0.5 && ox * rx + oz * rz < -0.7 ? [dwars] : [];
  });
  return breedtes.length ? Math.min(...breedtes) : null;
}

/** De kanten van bruggen waar een fiets tegen de leuning kan staan zonder de weg te versperren. */
export const ruimeBruggen = (randen: readonly Brugrand[]): Brugrand[] =>
  randen.filter((rand) => (brugbreedte(rand, randen) ?? RUIM_M) >= RUIM_M);

/** Zoekt van elke brug over het water de open zijkanten. */
export const zoekBrugranden = (delen: readonly Gronddeel[], zoek: Zoeker): Brugrand[] => voltooi(werkBrugranden(delen, zoek));

/** Hetzelfde, brug voor brug. */
export function werkBrugranden(delen: readonly Gronddeel[], zoek: Zoeker): Werk<Brugrand[]> {
  return verzamel(delen.filter(({ brug }) => brug), 1, ({ ringen }) => {
    const ring = ringen[0] ?? [];
    return rijg(ring.flatMap((punt, i) => boven(punt, ring[(i + 1) % ring.length]!, zoek) ?? []));
  });
}
