import type { Vloer } from '../../../wereld/typen';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Vlaksoort } from '../../basis/materialen';
import type { Drie } from '../../basis/vormen';
import { balustrade } from '../../onderdelen/hek';
import { openRanden } from '../randen';
import type { Vlakvraag } from '../vlakvraag';
import { DAK_Y, snijOpHoogte, STRAAT_Y } from './helling';

/** Van de vloer tot het dak, waar er een dak op ligt. */
const HOOFD_M = 2.75;
/** Is de muur lager dan dit, dan stap je er zo overheen en staat er geen hek. */
const HEK_VANAF_M = 0.35;

/** Vlak met een doorlopend patroon; de vloer zie je alleen van boven, het dak van twee kanten. */
function legVeelhoek(plaats: Bouwplaats, soort: Vlaksoort, hoeken: readonly Drie[]) {
  const uv = ([x, , z]: Drie): Punt => [x, z];
  for (let i = 1; i < hoeken.length - 1; i++) {
    const [a, b, c] = [hoeken[0]!, hoeken[i]!, hoeken[i + 1]!];
    const omhoog = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
    const [p, q, r] = omhoog ? [a, b, c] : [a, c, b];
    plaats.vlak(soort).vierhoek([p, q, r, r], [uv(p), uv(q), uv(r), uv(r)]);
    if (soort !== 'hal') plaats.vlak(soort).vierhoek([p, r, q, q], [uv(p), uv(r), uv(q), uv(q)]);
  }
}

/** Muur tussen twee schuine lijnen, van twee kanten te zien. */
function zetSchuineMuur(plaats: Bouwplaats, [a, b]: readonly [Punt, Punt], onder: (p: Punt) => number, boven: (p: Punt) => number) {
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ya, yb, ta, tb] = [onder(a), onder(b), boven(a), boven(b)];
  if (lang < 0.02 || Math.max(ta - ya, tb - yb) < 0.02) return;
  const hoeken: [Drie, Drie, Drie, Drie] = [[a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], tb, b[1]], [a[0], ta, a[1]]];
  const uv: [Punt, Punt, Punt, Punt] = [[0, ya], [lang, yb], [lang, tb], [0, ta]];
  plaats.vlak('wand').vierhoek(hoeken, uv);
  plaats.vlak('wand').vierhoek([hoeken[3], hoeken[2], hoeken[1], hoeken[0]], [uv[3], uv[2], uv[1], uv[0]]);
}

/**
 * Een helling van een tunnel naar de straat. Zolang er te weinig ruimte boven je hoofd is, is hij open, met muren tot de straat en een hek
 * erlangs. Dieper heeft hij een dak. Wat op straathoogte ligt tekenen we niet: daar ligt de stoep al.
 */
export function tekenHelling(plaats: Bouwplaats, vloer: Vloer, vraag: Vlakvraag) {
  const lokaal = (punt: Punt) => plaats.stelsel.naarLokaal(punt);
  const y = ([v, u]: Punt) => vloer.hoogte(...plaats.stelsel.naarWereld(v, u));
  const open = snijOpHoogte(vloer, DAK_Y, STRAAT_Y).map(lokaal);
  const dicht = snijOpHoogte(vloer, -Infinity, DAK_Y).map(lokaal);
  for (const vlak of [open, dicht]) if (vlak.length > 2) legVeelhoek(plaats, 'hal', vlak.map((punt): Drie => [punt[0], y(punt), punt[1]]));
  if (dicht.length > 2) legVeelhoek(plaats, 'beton', dicht.map((punt): Drie => [punt[0], y(punt) + HOOFD_M, punt[1]]));
  const diepst = dicht.length > 2 ? open.filter((punt) => Math.abs(y(punt) - DAK_Y) < 0.01) : [];
  if (diepst.length === 2) {
    const kop = diepst as [Punt, Punt];
    zetSchuineMuur(plaats, kop, () => DAK_Y + HOOFD_M, () => 0);
    balustrade(plaats, kop, 0);
  }
  for (const [van, tot] of openRanden(vloer, vraag)) {
    const [a, b] = [lokaal(van), lokaal(tot)];
    const op = (deel: number): Punt => [a[0] + (b[0] - a[0]) * deel, a[1] + (b[1] - a[1]) * deel];
    // Knip waar het dak begint en waar de stoep begint, zodat elke muur een rechte bovenkant heeft.
    const [ya, yb] = [y(a), y(b)];
    const knippen = [DAK_Y, STRAAT_Y, -HEK_VANAF_M].map((grens) => (grens - ya) / (yb - ya)).filter((deel) => deel > 0 && deel < 1);
    const delen = [0, ...knippen.toSorted((p, q) => p - q), 1];
    for (let i = 1; i < delen.length; i++) {
      const [p, q] = [op(delen[i - 1]!), op(delen[i]!)];
      const midden = op((delen[i - 1]! + delen[i]!) / 2);
      if (y(midden) > STRAAT_Y) continue;
      const boven = y(midden) < DAK_Y ? (punt: Punt) => y(punt) + HOOFD_M : () => 0;
      zetSchuineMuur(plaats, [p, q], y, boven);
      if (y(midden) > DAK_Y && y(midden) < -HEK_VANAF_M) balustrade(plaats, [p, q], 0);
    }
  }
}
