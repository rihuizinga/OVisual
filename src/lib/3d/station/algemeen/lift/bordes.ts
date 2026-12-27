import type { Werk } from '../../../navigatie/werk';
import type { Punt } from '../../../spoor/spoorpad';
import type { Vloer } from '../../../wereld/typen';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { ligtBinnen } from '../../basis/vlakzoeker';
import { SCHACHT, type Liftplan } from '../../verticaal/lift';
import type { Vlakvraag } from '../vlakvraag';

/** Verder dan dit is het geen bordes meer maar een gang die we zouden verzinnen. */
const VER_M = 18;
const BREED_M = 2.2;
/** Zo diep is de vloer voor de deur, en zo ver steekt hij onder de schacht door. */
const [VOOR_M, ACHTER_M, NAAST_M] = [2.2, 0.3, 0.35];
/** Vanaf dit verschil is het een andere verdieping. */
const VERDIEPING_M = 2.5;
const HOOFD_M = 2.2;
const VAN_SPOOR_M = 1.7;
/** Dichter bij het spoor ligt geen straat. */
const STRAAT_VAN_SPOOR_M = 3.5;
/** Ruimte die een trein boven het spoor nodig heeft. */
const TREIN_M = 5;

export interface Omgeving {
  /** Afstand tot het hart van het dichtstbijzijnde spoor, en de hoogte van de sporen. */
  totSpoor: (x: number, z: number) => number;
  spoorY: number;
  /** Vloeren waar je zonder trap van buiten komt: daar komt een bordes het liefst op uit. */
  buiten: ReadonlySet<string>;
}

type Stop = Liftplan['stops'][number];

/** Punten om de halve meter in een vierhoek. */
function raster([a, b, c, d]: readonly Punt[]): Punt[] {
  const stappen = (p: Punt, q: Punt) => Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5));
  const [n, m] = [stappen(a!, b!), stappen(a!, d!)];
  return Array.from({ length: (n + 1) * (m + 1) }, (_, i): Punt => {
    const [s, t] = [(i % (n + 1)) / n, Math.floor(i / (n + 1)) / m];
    const op = (k: 0 | 1) => (a![k] * (1 - s) + b![k] * s) * (1 - t) + (d![k] * (1 - s) + c![k] * s) * t;
    return [op(0), op(1)];
  });
}

/** Is er op deze hoogte plaats: geen trap of perron in de weg, en geen trein? */
function isVrij(vraag: Vlakvraag, { totSpoor, spoorY }: Omgeving, vlak: readonly Punt[], y: number): boolean {
  const bijTrein = y > spoorY - 1.5 && y < spoorY + TREIN_M;
  return raster(vlak).every((punt) => (!bijTrein || totSpoor(...punt) > VAN_SPOOR_M) && vraag.op(punt).every((vloer) => {
    const omhoog = vloer.hoogte(...punt) - y;
    // Ligt er al perron, dan paste de lift daar niet: het is er te smal om er nog langs te komen.
    const opZelfde = Math.abs(omhoog) < 0.1 && !['trap', 'lift', 'perron'].includes(vloer.soort);
    return opZelfde || omhoog < -0.6 || omhoog > HOOFD_M;
  }));
}

const afstand = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const isVlak = ({ vlak, hoogte }: Vloer) => vlak.every((punt) => Math.abs(hoogte(...punt) - hoogte(...vlak[0]!)) < 0.02);

/** Punt op de rand van een vloer dat het dichtst bij is. */
function dichtstBij(vlak: readonly Punt[], [x, z]: Punt): Punt {
  return vlak.map((a, i): Punt => {
    const b = vlak[(i + 1) % vlak.length]!;
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return [a[0] + dx * t, a[1] + dz * t];
  }).reduce((beste, punt) => (afstand(punt, [x, z]) < afstand(beste, [x, z]) ? punt : beste));
}

/** Strook van de deur tot net in de vloer waar hij op uitkomt. */
function strook([x, z]: Punt, [qx, qz]: Punt, ver: number): Punt[] {
  const [rx, rz] = [(qx - x) / ver, (qz - z) / ver];
  const [ex, ez] = [qx + rx * 0.6, qz + rz * 0.6];
  const h = BREED_M / 2;
  return [[x - rz * h, z + rx * h], [ex - rz * h, ez + rx * h], [ex + rz * h, ez - rx * h], [x + rz * h, z - rx * h]];
}

/**
 * Een lift van een loopbrug, naast de sporen, waar de kaart beneden niets kent: die komt op straat uit. Dat is een schatting. Alleen een
 * bordes op straathoogte; de straat zelf legt de wereld.
 */
function naarStraat(vraag: Vlakvraag, omgeving: Omgeving, id: string, vlak: Punt[], stop: Stop) {
  if (stop.y < VERDIEPING_M || omgeving.spoorY !== 0) return null;
  const naastSpoor = vlak.every((punt) => omgeving.totSpoor(...punt) > STRAAT_VAN_SPOOR_M);
  if (!naastSpoor || !isVrij(vraag, omgeving, vlak, 0)) return null;
  const vloer: Vloer = { id: `gang:bordes-${id}-straat`, soort: 'gang', vlak, hoogte: () => 0 };
  return { stops: [stop, { ...stop, y: 0, vloer: vloer.id }], vloeren: [vloer] };
}

/**
 * Een lift uit de bron waar maar op één verdieping vloer ligt. Legt op de andere verdieping een bordes voor de deur, met een korte
 * strook naar de dichtstbijzijnde vloer. Die twee vloeren zijn een schatting; hun naam begint met `gang:bordes`.
 */
export function* legLiftbordes(
  plaats: Bouwplaats, vraag: Vlakvraag, omgeving: Omgeving, id: string, [v, u]: Punt, stop: Stop,
): Werk<{ stops: Stop[]; vloeren: Vloer[] } | null> {
  const { naarWereld } = plaats.stelsel;
  const { buiten } = omgeving;
  const { kant } = stop;
  const deur = naarWereld(v + kant * (SCHACHT[0] / 2 + 1), u);
  const bij = plaats.vloeren.filter((vloer) => ['gang', 'straat', 'perron'].includes(vloer.soort) && isVlak(vloer))
    .map((vloer) => {
      const punt = dichtstBij(vloer.vlak, deur);
      return { id: vloer.id, y: vloer.hoogte(...deur), punt, ver: ligtBinnen(deur, vloer.vlak) ? 0 : afstand(punt, deur) };
    })
    .filter(({ y, ver }) => ver < VER_M && Math.abs(y - stop.y) > VERDIEPING_M)
    .toSorted((a, b) => Number(buiten.has(b.id)) - Number(buiten.has(a.id)) || a.ver - b.ver);
  const [van, tot] = [v - kant * (SCHACHT[0] / 2 + ACHTER_M), v + kant * (SCHACHT[0] / 2 + VOOR_M)];
  const half = SCHACHT[1] / 2 + NAAST_M;
  const bordes = rechthoek(Math.min(van, tot), u - half, Math.max(van, tot), u + half).map(([a, b]) => naarWereld(a, b));
  for (const { y, punt, ver } of bij.slice(0, 24)) {
    yield;
    const vlakken = [bordes, ...(ver > 0.2 ? [strook(deur, punt, ver)] : [])];
    if (!vlakken.every((vlak) => isVrij(vraag, omgeving, vlak, y))) continue;
    const vloeren = vlakken.map((vlak, i): Vloer => ({ id: `gang:bordes-${id}-${i}`, soort: 'gang', vlak, hoogte: () => y }));
    const stops = [stop, { ...stop, y, vloer: vloeren[0]!.id }].toSorted((a, b) => b.y - a.y);
    return { stops, vloeren };
  }
  return naarStraat(vraag, omgeving, id, bordes, stop);
}
