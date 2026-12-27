import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { Oppervlak } from '../basis/oppervlak';
import { doos, verf, type Drie, type Verf } from '../basis/vormen';
import { licht } from '../onderdelen/verven';
import { DELEN, GEVELS, HOUTWAND, METRO_GAT, PLAFOND, VLOER, type Gevel, type Hoogte, type Plafonddeel } from './vorm';

type Naar = (punt: Drie) => Drie;
const STIJL: Verf = { kleur: '#2b2e31', ruw: 0.5, metaal: 0.4 };
const SCHERM: Verf = { kleur: '#16324f', ruw: 0.3 };
const LAMP = licht('#fff0d6', 1);
const [SPLEET_M, SPOT_M] = [0.9, 0.22];

const min = (a: Drie, b: Drie): Drie => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const maal = (a: Drie, k: number): Drie => [a[0] * k, a[1] * k, a[2] * k];
const plus = (a: Drie, b: Drie): Drie => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const punt = (a: Drie, b: Drie) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kruis = (a: Drie, b: Drie): Drie => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const een = (a: Drie) => maal(a, 1 / Math.hypot(...a));

/** Assen in een plat deel: `langs` de latten en `dwars` erop. */
function assen({ hoeken: [begin, tweede, derde], naar }: Plafonddeel) {
  const langs = een(min(naar, begin!));
  const recht = een(kruis(min(tweede!, begin!), min(derde!, begin!)));
  return { begin: begin!, langs, dwars: een(kruis(recht, langs)), recht };
}

function legLatten(vlak: Oppervlak, deel: Plafonddeel, naar: Naar) {
  const { begin, langs, dwars } = assen(deel);
  const uv = (hoek: Drie): Punt => [punt(min(hoek, begin), dwars), punt(min(hoek, begin), langs)];
  for (let i = 2; i < deel.hoeken.length; i++) {
    const [b, c] = [deel.hoeken[i - 1]!, deel.hoeken[i]!];
    vlak.vierhoek([naar(begin), naar(b), naar(c), naar(c)], [uv(begin), uv(b), uv(c), uv(c)]);
  }
}

/** Een smalle baan licht, net onder het plafond. */
function baan(vlak: Oppervlak, hoogte: Hoogte, [[ax, az], [bx, bz]]: readonly [Punt, Punt], breed: number, naar: Naar) {
  const lang = Math.hypot(bx - ax, bz - az);
  const [zx, zz] = [(-(bz - az) / lang) * (breed / 2), ((bx - ax) / lang) * (breed / 2)];
  const hoek = (x: number, z: number): Drie => naar([x, hoogte(x, z) - 0.06, z]);
  vlak.vierhoek(
    [hoek(ax + zx, az + zz), hoek(bx + zx, bz + zz), hoek(bx - zx, bz - zz), hoek(ax - zx, az - zz)], [[0, 0], [1, 0], [1, 1], [0, 1]],
  );
}

const SPLETEN: readonly (readonly [Punt, Punt])[] = [
  [[52, 62], [57, 78]], [[60, 72], [66, 92]], [[52, 90], [57, 108]], [[70, 98], [76, 116]], [[80, 92], [85, 108]],
];

/** Grote lichtsleuven in het midden en rijen kleine spots; aantal en plek zijn naar de foto geschat. */
function hangLicht(plaats: Bouwplaats, naar: Naar) {
  const vlak = new Oppervlak();
  for (const lijn of SPLETEN) baan(vlak, PLAFOND.groot, lijn, SPLEET_M, naar);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) {
    const [x, z] = [16 + i * 11.5 - k * 3.4, 58 - i * 3.8 + k * 0.6 - k * 6];
    if (z > 66 - x * 0.33) continue;
    baan(vlak, PLAFOND.plat, [[x, z], [x + SPOT_M, z]], SPOT_M, naar);
  }
  plaats.lak(verf(vlak.bouw(), LAMP));
}

/** Glas van de vloer tot het plafond, met stevige donkere stijlen. */
function zetGevel(plaats: Bouwplaats, { lijn: [[ax, az], [bx, bz]], top, vakken }: Gevel, naar: Naar) {
  const op = (t: number): Punt => [ax + (bx - ax) * t, az + (bz - az) * t];
  const [a, b] = [naar([ax, 0, az]), naar([bx, 0, bz])];
  const [ya, yb] = [top(ax, az), top(bx, bz)];
  const lang = Math.hypot(bx - ax, bz - az);
  plaats.vlak('glas').vierhoek([a, b, [b[0], yb, b[2]], [a[0], ya, a[2]]], [[0, 0], [lang, 0], [lang, yb], [0, ya]]);
  for (let i = 0; i <= vakken; i++) {
    const [x, z] = op(i / vakken);
    const [v, , u] = naar([x, 0, z]);
    plaats.lak(doos([0.16, top(x, z), 0.16], [v, 0, u], STIJL));
  }
}

/** Het grote liggende beeldscherm in de houten wand. Wat erop te zien is weten we niet, dus het blijft een effen vlak. */
function hangScherm(plaats: Bouwplaats, naar: Naar) {
  const { langs, dwars, recht } = assen(HOUTWAND);
  const [a, b, c] = HOUTWAND.hoeken;
  const midden = plus(maal(plus(plus(a!, b!), c!), 1 / 3), maal(langs, 4));
  // Naar de kant van de hal toe, dus van de lage zijde af.
  const los = maal(recht, recht[0] < 0 ? 0.12 : -0.12);
  const hoek = (l: number, d: number) => naar(plus(plus(midden, los), plus(maal(langs, l), maal(dwars, d))));
  const vlak = new Oppervlak();
  vlak.vierhoek([hoek(-9, -2.2), hoek(9, -2.2), hoek(9, 2.2), hoek(-9, 2.2)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  plaats.lak(verf(vlak.bouw(), SCHERM));
}

/** De grote hal, los van de poortjes en winkels die erin komen. */
export function bouwRotterdamhal(plaats: Bouwplaats) {
  plaats.laag = 'boven';
  const naar: Naar = ([x, y, z]) => {
    const [v, u] = plaats.stelsel.naarLokaal([x, z]);
    return [v, y, u];
  };
  const lokaal = (punten: readonly Punt[]) => punten.map((plek) => plaats.stelsel.naarLokaal(plek));
  for (const deel of DELEN) legLatten(plaats.vlak('hout'), deel, naar);
  hangLicht(plaats, naar);
  hangScherm(plaats, naar);
  for (const gevel of GEVELS) zetGevel(plaats, gevel, naar);
  plaats.vlak('hal').vlak(lokaal(VLOER), 0.03, [lokaal(METRO_GAT)]);
}
