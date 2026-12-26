import type { Stationstrap } from '../../../navigatie';
import type { Punt } from '../../../spoor/spoorpad';
import { maakSpoorruimte } from '../../../navigatie/vloeren/spoorruimte';
import type { Vloer } from '../../../wereld/typen';
import type { Kaartperron, Stationskaart } from '../meetKaart';
import { maakVlakvraag, type Vlakvraag } from '../vlakvraag';

const STAP_M = 0.5;
/** Smaller dan dit kun je er naast de veiligheidsstrook niet goed langs. */
const SMAL_M = 2;
/** Langere stukken zijn geen uitsparing voor een kiosk of trap meer, maar echt geen perron. */
const LANG_M = 20;
const GRIJP_M = 0.4;
const VAN_SPOOR_M = 1.4;

export interface Snede {
  u: number;
  van: number;
  tot: number;
}

/** Alle stukken van een vlak dwars op het spoor, op deze plek langs het spoor. */
export function sneden(vlak: readonly Punt[], u: number): Snede[] {
  const randen = vlak.flatMap(([v0, u0], i) => {
    const [v1, u1] = vlak[(i + 1) % vlak.length]!;
    return u0 > u === u1 > u ? [] : [v0 + ((v1 - v0) * (u - u0)) / (u1 - u0)];
  }).toSorted((a, b) => a - b);
  return randen.flatMap((tot, i) => (i % 2 === 1 ? [{ u, van: randen[i - 1]!, tot }] : []));
}

/** Het breedste stuk perron dwars op het spoor. */
export function snijd(vlakken: readonly (readonly Punt[])[], u: number): Snede | null {
  let beste: Snede | null = null;
  for (const snede of vlakken.flatMap((vlak) => sneden(vlak, u))) {
    if (!beste || snede.tot - snede.van > beste.tot - beste.van) beste = snede;
  }
  return beste;
}

/** Perrons die in elkaars verlengde liggen horen bij elkaar, ook als de kaart er een gat tussen laat. */
function zoekSmal(vlakken: readonly (readonly Punt[])[]): [Snede, Snede][] {
  const us = vlakken.flat().map(([, u]) => u);
  const [stukken, einde]: [[Snede, Snede][], number] = [[], Math.max(...us)];
  let vorige: Snede | null = null;
  let onderbroken = false;
  for (let u = Math.min(...us) + STAP_M / 2; u < einde; u += STAP_M) {
    const hier = snijd(vlakken, u);
    if (!hier || hier.tot - hier.van < SMAL_M) {
      onderbroken = true;
      continue;
    }
    const sluitAan = vorige && Math.min(vorige.tot, hier.tot) - Math.max(vorige.van, hier.van) > SMAL_M;
    if (onderbroken && vorige && sluitAan && u - vorige.u < LANG_M) stukken.push([vorige, hier]);
    [vorige, onderbroken] = [hier, false];
  }
  return stukken;
}

/**
 * De kaart laat perron weg waar een kiosk, trap of lift staat. Blijft er te weinig over om langs te lopen, dan vullen we het aan tot de
 * breedte ernaast. Dat is een schatting; over een spoor of trap gebeurt het nooit.
 */
export function vulPerronsAan(kaart: Stationskaart): void {
  const { stelsel, perrons, perronY, treinsporen } = kaart;
  const ruimte = maakSpoorruimte(treinsporen);
  const vraag = maakVlakvraag(kaart.vloeren);
  const vlakken = new Map(perrons.map((perron) => [perron, perron.vloer.vlak.map(stelsel.naarLokaal)]));
  const ernaast = (a: Kaartperron, b: Kaartperron) => {
    const [[va, ua], [vb, ub]] = [vlakken.get(a)!, vlakken.get(b)!].map((vlak) => [vlak.map(([v]) => v), vlak.map(([, u]) => u)]) as
      [[number[], number[]], [number[], number[]]];
    const gat = Math.max(Math.min(...ua) - Math.max(...ub), Math.min(...ub) - Math.max(...ua));
    return gat > 0 && gat < LANG_M && Math.min(...va) < Math.max(...vb) && Math.min(...vb) < Math.max(...va);
  };
  const erbij = new Map<string, Vloer>();
  for (const perron of perrons) {
    if (perron.klein) continue;
    const rij = [perron, ...perrons.filter((ander) => ernaast(perron, ander))];
    for (const [a, b] of zoekSmal(rij.map((lid) => vlakken.get(lid)!))) {
      const hoeken: Punt[] = [[a.van, a.u - GRIJP_M], [a.tot, a.u - GRIJP_M], [b.tot, b.u + GRIJP_M], [b.van, b.u + GRIJP_M]];
      const vlak = hoeken.map(([v, u]) => stelsel.naarWereld(v, u));
      if (!isVrij(vlak, perronY, vraag, ruimte.tot)) continue;
      const sleutel = `${Math.round(a.u)}:${Math.round(a.van)}`;
      if (!erbij.has(sleutel)) erbij.set(sleutel, { id: `perron:aan${erbij.size}`, soort: 'perron', vlak, hoogte: () => perronY });
    }
  }
  for (const vloer of erbij.values()) neemOp(kaart, vloer);
}

function neemOp({ vloeren, perrons }: Stationskaart, vloer: Vloer) {
  vloeren.push(vloer);
  perrons.push({ id: vloer.id, vloer, sporen: [], klein: true });
}

/** Ligt hier geen trap en blijft het van het spoor? Vraagt een raster van punten in de vierhoek. */
function isVrij([a, b, c, d]: readonly Punt[], y: number, vraag: Vlakvraag, totSpoor: (x: number, z: number) => number): boolean {
  const DELEN = 8;
  for (let i = 0; i <= DELEN; i++) {
    for (let k = 0; k <= DELEN; k++) {
      const [s, t] = [i / DELEN, k / DELEN];
      const op = (as: 0 | 1) => (a![as] * (1 - s) + b![as] * s) * (1 - t) + (d![as] * (1 - s) + c![as] * s) * t;
      const [x, z] = [op(0), op(1)];
      if (totSpoor(x, z) < VAN_SPOOR_M) return false;
      if (vraag.op([x, z]).some((vloer) => vloer.soort === 'trap' && Math.abs(vloer.hoogte(x, z) - y) > 0.4)) return false;
    }
  }
  return true;
}

const BORDES_M = 1.5;
const OPZIJ_M = [0, 0.8, -0.8, 1.6, -1.6];

/** Een trap die op de kaart net naast het perron uitkomt, krijgt een bordes tot op het perron. Ook dat is een schatting. */
export function legBordessen(kaart: Stationskaart, trappen: readonly Stationstrap[]): void {
  const { perronY, treinsporen } = kaart;
  const ruimte = maakSpoorruimte(treinsporen);
  const vraag = maakVlakvraag(kaart.vloeren);
  trappen.forEach(({ lijn, breedte }, i) => {
    const top = lijn.at(-1)!;
    const onder = lijn.toReversed().find(([x, , z]) => Math.hypot(x - top[0], z - top[2]) > 0.3);
    if (!onder || Math.abs(top[1] - perronY) > 0.4) return;
    const lengte = Math.hypot(top[0] - onder[0], top[2] - onder[2]);
    const [rx, rz] = [(top[0] - onder[0]) / lengte, (top[2] - onder[2]) / lengte];
    const op = (vooruit: number, opzij: number): Punt => [top[0] + rx * vooruit - rz * opzij, top[2] + rz * vooruit + rx * opzij];
    const opPerron = (punt: Punt) => vraag.bij(punt, perronY)?.soort === 'perron';
    if (vraag.bij(op(0.9, 0), perronY)) return;
    const naast = OPZIJ_M.find((opzij) => opPerron(op(0.9, opzij)));
    if (naast === undefined) return;
    const half = breedte / 2;
    const [links, rechts] = [Math.min(-half, naast - 0.4), Math.max(half, naast + 0.4)];
    const vlak = [op(-0.2, links), op(-0.2, rechts), op(BORDES_M, rechts), op(BORDES_M, links)];
    if (isVrij(vlak, perronY, vraag, ruimte.tot)) neemOp(kaart, { id: `perron:bordes${i}`, soort: 'perron', vlak, hoogte: () => perronY });
  });
}
