import type { Punt } from '../../../spoor/spoorpad';
import { verzamel, voltooi, type Werk } from '../../../navigatie/werk';
import { knipOpPijler, zoekBogen, type Brugboog } from './bogen';
import type { Brugrand } from './brugranden';
import { vereenvoudig } from './vereenvoudig';
import type { Zoeker } from './zoekGrond';

/** In zulke stappen volgen we de waterkant voorbij het einde van een brug, hooguit zo ver. */
const [STAP_M, VERST_M] = [0.25, 8];
/** Zoveel mag de waterkant per stap opzij gaan; anders draait de kade weg van de brug. Direct naast de boog springt hij vaak uit. */
const [OPZIJ_M, SPRONG_M] = [0.2, 0.7];
/** Eindigt een leuning zo dicht bij de volgende, zoals op de pijler tussen twee bogen, dan hoort het gat dicht. */
const GAT_M = 1.2;
const FIJN_M = 0.05;
/** Een bocht kleiner dan dit laten we recht. */
const RECHT_M = 0.12;
/** Zo ver loopt een leuning op het land nog door, zodat hij niet precies boven het water ophoudt. */
const OP_LAND_M = 0.5;

/** De waterkant vanaf `begin` in de richting van de brug, tot hij ophoudt of wegdraait. `naarWater` wijst van de brug af. */
function volgWaterkant(begin: Punt, [rx, rz]: Punt, [wx, wz]: Punt, zoek: Zoeker): Punt[] {
  const op = (s: number, d: number): Punt => [begin[0] + rx * s + wx * d, begin[1] + rz * s + wz * d];
  const nat = (s: number, d: number) => zoek(op(s, d))?.peil === 'water';
  const punten = [begin];
  let opzij = 0;
  let s = STAP_M;
  for (; s <= VERST_M; s += STAP_M) {
    const ver = punten.length > 1 ? OPZIJ_M : SPRONG_M;
    const kanten = Array.from({ length: Math.round((2 * ver) / FIJN_M) }, (_, i) => opzij - ver + (i + 0.5) * FIJN_M);
    const randen = kanten.filter((d) => !nat(s, d - FIJN_M / 2) && nat(s, d + FIJN_M / 2));
    const kant = randen.sort((a, b) => Math.abs(a - opzij) - Math.abs(b - opzij))[0];
    if (kant === undefined) break;
    opzij = kant;
    punten.push(op(s, opzij));
  }
  // Achter de laatste waterkant ligt land; daar eindigt de leuning. Ligt er water, dan draait de kade weg.
  if (s <= VERST_M && !nat(s - STAP_M + OP_LAND_M, opzij)) punten.push(op(s - STAP_M + OP_LAND_M, opzij));
  return punten.length > 1 ? vereenvoudig(punten, RECHT_M) : [];
}

/** De pijlers tussen twee bogen van dezelfde brug: op de kaart hoort zo'n stukje bij geen van beide. */
export const zoekPijlers = (randen: readonly Brugrand[]): Brugrand[] => randen.flatMap((rand) => {
  const { a, b, water } = rand;
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const volgende = randen.find((ander) => {
    const [gx, gz] = [ander.a[0] - b[0], ander.a[1] - b[1]];
    const gat = Math.hypot(gx, gz);
    return ander !== rand && gat > 0.05 && gat <= GAT_M && gx * (b[0] - a[0]) + gz * (b[1] - a[1]) > 0.7 * gat * lang;
  });
  return volgende ? [{ a: b, b: volgende.a, water }] : [];
});

/**
 * De leuningen van alle bruggen. Een oude grachtenbrug heeft aan weerszijden een stenen landhoofd dat nog meters langs het water
 * loopt; de leuning gaat daar door tot aan de straat.
 */
export const zoekLeuningen = (randen: readonly Brugrand[], zoek: Zoeker): Brugrand[] => voltooi(werkLeuningen(randen, zoek));

function werkLeuningen(randen: readonly Brugrand[], zoek: Zoeker): Werk<Brugrand[]> {
  return verzamel(randen, 2, (rand) => {
    const { a, b, water } = rand;
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [rx, rz] = [(b[0] - a[0]) / lang, (b[1] - a[1]) / lang];
    const naarWater: Punt = [-rz, rx];
    // Sluit hier al een volgend stuk van dezelfde brug aan, dan is er geen einde.
    const eind = (plek: Punt) => randen.every((ander) => ander === rand
      || [ander.a, ander.b].every(([x, z]) => Math.hypot(x - plek[0], z - plek[1]) > GAT_M));
    const stukken = (punten: Punt[]) => punten.slice(1).map((punt, i): [Punt, Punt] => [punten[i]!, punt]);
    const na = eind(b) ? stukken(volgWaterkant(b, [rx, rz], naarWater, zoek)) : [];
    const voor = eind(a) ? stukken(volgWaterkant(a, [-rx, -rz], naarWater, zoek)) : [];
    return [rand, ...na.map(([p, q]) => ({ a: p, b: q, water })), ...voor.map(([p, q]) => ({ a: q, b: p, water }))];
  });
}

export interface Bruggen {
  bogen: readonly Brugboog[];
  /** Het metselwerk tussen twee bogen. */
  pijlers: readonly Brugrand[];
  leuningen: readonly Brugrand[];
}

export const brugdelen = (heel: readonly Brugrand[], zoek: Zoeker): Bruggen => voltooi(werkBrugdelen(heel, zoek));

/** Hetzelfde in kleine hapjes, voor onderweg. */
export function* werkBrugdelen(heel: readonly Brugrand[], zoek: Zoeker): Werk<Bruggen> {
  const randen = yield* verzamel(heel, 10, (rand) => knipOpPijler(rand, zoek));
  const bogen = zoekBogen(randen);
  yield;
  return { bogen, pijlers: zoekPijlers(randen), leuningen: yield* werkLeuningen(randen, zoek) };
}
