import type { Werk } from '../../navigatie/werk';
import type { Vloer } from '../../wereld/typen';
import type { Punt } from '../../spoor/spoorpad';
import { PERRON_Y, SPOOR_Y } from '../../spoor/wereld';
import { ligtBinnen } from '../basis/vlakzoeker';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import type { Vlaksoort } from '../basis/materialen';
import { platVlak, type Drie, type Verf } from '../basis/vormen';
import { verdeelVak, type Halplan, type Vak } from './halplan';
import type { Kaartperron } from './meetKaart';
import { isHelling } from './helling/helling';
import { tekenHelling } from './helling/tekenHelling';
import { maakStrepen } from './perron/strepen';
import { kiesGaten } from './perron/trapgat';
import { openRanden } from './randen';
import { plafondgaten, TUNNEL_M, wandstukken } from './tunnelwand';
import type { Vlakvraag } from './vlakvraag';

const STAP_M = 0.4;
const DIKTE_M = 0.45;
const HEK_M = 1.1;
/** Van de rand van het perron naar het spoor. */
const PERRON_DIEP_M = PERRON_Y - SPOOR_Y + 0.2;
/** Iets boven de vloer, zodat strepen niet flikkeren. */
const STREEP_M = 0.005;

const WITTE_LIJN: Verf = { kleur: '#f6f5ef', ruw: 0.6 };

const lokaal = ({ stelsel }: Bouwplaats, punten: readonly Punt[]) => punten.map((punt) => stelsel.naarLokaal(punt));

/** Vierhoek met doorlopend patroon; de hoogte mag per hoek verschillen. */
function leg(plaats: Bouwplaats, soort: Vlaksoort, hoeken: readonly Drie[], tint = 1) {
  // Bovenkant boven, welke kant de hoeken ook rondgaan.
  const [p, q, r] = hoeken as [Drie, Drie, Drie];
  const omhoog = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0;
  const [a, b, c, d] = (omhoog ? hoeken : hoeken.toReversed()) as [Drie, Drie, Drie, Drie];
  const uv = ([x, , z]: Drie): Punt => [x, z];
  plaats.vlak(soort).vierhoek([a, b, c, d], [uv(a), uv(b), uv(c), uv(d)], [tint, tint, tint, tint]);
}

/**
 * Strook van de kaart, met de openingen eruit gelaten. Openingen steken vaak over de rand; daarom lopen we de strook in kleine
 * stukjes af en slaan we over wat in een opening ligt.
 */
function legStrook(plaats: Bouwplaats, { vlak, gaten = [], hoogte }: Vloer, soort: Vlaksoort, omhoog = 0) {
  const [a, b, c, d] = vlak as [Punt, Punt, Punt, Punt];
  const [lang, breed] = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(d[0] - a[0], d[1] - a[1])];
  const [nl, nb] = gaten.length > 0 ? [Math.ceil(lang / STAP_M), Math.ceil(breed / STAP_M)] : [1, 1];
  const op = (s: number, t: number): Punt => [0, 1].map((k) =>
    (a[k]! * (1 - s) + b[k]! * s) * (1 - t) + (d[k]! * (1 - s) + c[k]! * s) * t) as unknown as Punt;
  const hoek = (s: number, t: number): Drie => {
    const [x, z] = op(s, t);
    const [v, u] = plaats.stelsel.naarLokaal([x, z]);
    return [v, hoogte(x, z) + omhoog, u];
  };
  for (let j = 0; j < nb; j++) {
    let begin: number | null = null;
    for (let i = 0; i <= nl; i++) {
      const vrij = i < nl && !gaten.some((gat) => ligtBinnen(op((i + 0.5) / nl, (j + 0.5) / nb), gat));
      if (vrij && begin === null) begin = i;
      if (vrij || begin === null) continue;
      const [s0, s1, t0, t1] = [begin / nl, i / nl, j / nb, (j + 1) / nb];
      leg(plaats, soort, [hoek(s0, t0), hoek(s1, t0), hoek(s1, t1), hoek(s0, t1)]);
      begin = null;
    }
  }
}

/** Muren en een plafond in een tunnel, een glazen hek langs een brug. */
function legRand(plaats: Bouwplaats, vloer: Vloer, vraag: Vlakvraag) {
  const y = vloer.hoogte(...vloer.vlak[0]!);
  const onderGronds = y < -2;
  for (const rand of openRanden(vloer, vraag)) {
    if (onderGronds) {
      for (const { lijn, tot } of wandstukken(rand, y, vraag)) plaats.vlak('wand').wand(lokaal(plaats, lijn), y, tot);
    } else {
      plaats.vlak('glas').wand(lokaal(plaats, rand), y, y + HEK_M);
      plaats.vlak('beton').wand(lokaal(plaats, rand), y - DIKTE_M, y);
    }
  }
}

const binnenHal = (plaats: Bouwplaats, hal: Halplan | null, { vlak, hoogte }: Vloer) => hal !== null
  && Math.abs(hoogte(...vlak[0]!) - hal.y) < 0.1
  && lokaal(plaats, vlak).every(([v, u]) => v > hal.v[0] - 0.01 && v < hal.v[1] + 0.01 && u > hal.u[0] && u < hal.u[1]);

const isPerron = ({ soort }: Vloer) => soort === 'perron';

/** Gangen, bruggen en tunnels. Wat op straat ligt, tekent de wereld zelf. */
export function* tekenGangen(
  plaats: Bouwplaats,
  gangen: readonly Vloer[],
  vraag: Vlakvraag,
  hal: Halplan | null,
  perronY: number,
): Werk<void> {
  for (const vloer of gangen) {
    const y = vloer.hoogte(...vloer.vlak[0]!);
    if (binnenHal(plaats, hal, vloer)) continue;
    // Een pad over het perron is op de kaart een lijn, maar in het echt gewoon perronvloer.
    if (vloer.vlak.every((punt) => vraag.op(punt).some((ander) => isPerron(ander) && Math.abs(ander.hoogte(...punt) - y) < 0.1))) continue;
    if (isHelling(vloer)) {
      tekenHelling(plaats, vloer, vraag);
      yield;
      continue;
    }
    legStrook(plaats, vloer, Math.abs(y - perronY) < 0.3 ? 'perron' : 'hal');
    if (y > 2) legStrook(plaats, vloer, 'beton', -DIKTE_M);
    if (y < -2) legStrook(plaats, { ...vloer, gaten: [...(vloer.gaten ?? []), ...plafondgaten(vloer, vraag)] }, 'beton', TUNNEL_M);
    if (Math.abs(y) > 2) legRand(plaats, vloer, vraag);
    yield;
  }
}

interface Halgaten {
  trapgaten: readonly Vak[];
  schachten: readonly Vak[];
  /** Hier legt de winkel zijn eigen vloer. */
  panden: readonly Vak[];
}

/** Vloer van de hal, met de onderkant die je vanaf het perron ziet en een rand rond elke opening. */
export function* tekenHal(plaats: Bouwplaats, hal: Halplan, { trapgaten, schachten, panden }: Halgaten, vloer: Vloer, vraag: Vlakvraag) {
  const heel: Vak = [hal.v[0], hal.u[0], hal.v[1], hal.u[1]];
  const hoeken = ([v0, u0, v1, u1]: Vak, y: number): Drie[] => [[v0, y, u0], [v0, y, u1], [v1, y, u1], [v1, y, u0]];
  for (const stuk of verdeelVak(heel, [...trapgaten, ...schachten, ...panden])) leg(plaats, 'hal', hoeken(stuk, hal.y));
  for (const stuk of verdeelVak(heel, [...trapgaten, ...schachten])) leg(plaats, 'beton', hoeken(stuk, hal.y - DIKTE_M), 0.7);
  for (const [v0, u0, v1, u1] of trapgaten) {
    yield;
    plaats.vlak('beton').wand([[v0, u0], [v1, u0], [v1, u1], [v0, u1], [v0, u0]], hal.y - DIKTE_M, hal.y);
    // Een hek langs het gat, behalve waar je de trap op stapt.
    const gat = { ...vloer, gaten: [], vlak: rechthoek(v0, u0, v1, u1).map(([v, u]) => plaats.stelsel.naarWereld(v, u)) };
    for (const rand of openRanden(gat, vraag, -1)) plaats.vlak('glas').wand(lokaal(plaats, rand), hal.y, hal.y + HEK_M);
  }
  // De gevel staat hierop; van buiten zie je de rand van de vloer.
  plaats.vlak('beton').wand([[hal.v[0], hal.u[0]], [hal.v[1], hal.u[0]], [hal.v[1], hal.u[1]], [hal.v[0], hal.u[1]], [hal.v[0], hal.u[0]]],
    hal.y - DIKTE_M, hal.y);
}

/** Perron met een dichte rand, een witte streep en een geleidelijn. */
export function tekenPerron(
  plaats: Bouwplaats, { vloer: { vlak, gaten = [], hoogte }, klein }: Kaartperron, vraag: Vlakvraag,
  totSpoor: (x: number, z: number) => number,
) {
  const y = hoogte(...vlak[0]!);
  const omtrek = lokaal(plaats, vlak);
  const isTrap = (midden: Punt) => vraag.op(plaats.stelsel.naarWereld(...midden)).some(({ soort }) => soort === 'trap');
  const heel = kiesGaten(omtrek, gaten.map((gat) => lokaal(plaats, gat)), isTrap);
  plaats.vlak('perron').vlak(omtrek, y, heel);
  plaats.vlak('beton').wand([...omtrek, omtrek[0]!], y - PERRON_DIEP_M, y, { onder: 0.4, boven: 0.75 });
  if (klein) return;
  const { wit, geleide } = maakStrepen(omtrek, heel, (punt) => totSpoor(...plaats.stelsel.naarWereld(...punt)));
  for (const hoeken of geleide) leg(plaats, 'geleide', hoeken.map(([v, u]): Drie => [v, y + STREEP_M, u]));
  for (const hoeken of wit) plaats.lak(platVlak(hoeken, y + STREEP_M, WITTE_LIJN));
}
