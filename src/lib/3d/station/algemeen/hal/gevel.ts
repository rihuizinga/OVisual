import type { Punt } from '../../../spoor/spoorpad';
import type { Vloer } from '../../../wereld/typen';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { WEGWIJZERBLAUW } from '../../../borden/tekenWegwijzer';
import { nsLogo } from '../../../merken/ns';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { opLijn } from '../../basis/lijnwerk';
import { doos, type Verf } from '../../basis/vormen';
import { DONKERSTAAL } from '../../onderdelen/verven';
import type { Halplan } from '../halplan';
import { openRanden } from '../randen';
import type { Vlakvraag } from '../vlakvraag';
import type { Dakvorm } from './dakvorm';
import type { Ingang } from './ingangen';

const STIJL_M = 3;
/** Zo hoog blijft de opening waar je naar binnen loopt. */
const POORT_M = 3.4;
const REGEL: Verf = DONKERSTAAL;

type Muurstuk = readonly [a: Punt, b: Punt, dicht: boolean];

/** Verdeelt een zijde in dichte stukken en doorgangen. */
function verdeelZijde(a: Punt, b: Punt, dicht: readonly (readonly [Punt, Punt])[]): Muurstuk[] {
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const weg = ([v, u]: Punt) => ((v - a[0]) * (b[0] - a[0]) + (u - a[1]) * (b[1] - a[1])) / lengte;
  const opzij = ([v, u]: Punt) => Math.abs((v - a[0]) * (b[1] - a[1]) - (u - a[1]) * (b[0] - a[0])) / lengte;
  const op = (m: number): Punt => [a[0] + ((b[0] - a[0]) * m) / lengte, a[1] + ((b[1] - a[1]) * m) / lengte];
  const stukken = dicht.filter(([p, q]) => opzij(p) < 0.05 && opzij(q) < 0.05)
    .map(([p, q]) => [weg(p), weg(q)].toSorted((x, y) => x - y) as [number, number]).toSorted((x, y) => x[0] - y[0]);
  const uit: Muurstuk[] = [];
  let vanaf = 0;
  for (const [van, tot] of [...stukken, [lengte, lengte] as const]) {
    if (van - vanaf > 0.02) uit.push([op(vanaf), op(van), false]);
    if (tot - van > 0.02) uit.push([op(van), op(tot), true]);
    vanaf = Math.max(vanaf, tot);
  }
  return uit;
}

/** Glas tot aan het dak, met staanders en regels. Boven een doorgang begint het glas hoger. */
function glaswand(plaats: Bouwplaats, [a, b, dicht]: Muurstuk, y: number, dak: Dakvorm) {
  const voet = dicht ? y : y + POORT_M;
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const graden = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  const punten = opLijn([a, b], lengte / Math.max(1, Math.round(lengte / STIJL_M))).map(({ v, u }): Punt => [v, u]);
  const staanders = [a, ...punten, b].filter(([v, u], i, alle) => i === 0 || Math.hypot(v - alle[i - 1]![0], u - alle[i - 1]![1]) > 0.3);
  const glas = plaats.vlak('glas');
  for (let i = 1; i < staanders.length; i++) {
    const [p, q] = [staanders[i - 1]!, staanders[i]!];
    glas.vierhoek(
      [[p[0], voet, p[1]], [q[0], voet, q[1]], [q[0], dak(...q), q[1]], [p[0], dak(...p), p[1]]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
    );
  }
  for (const [v, u] of staanders) {
    const hoog = dak(v, u) - voet;
    plaats.lak(doos([0.18, hoog, 0.07], [v, voet + hoog / 2, u], REGEL, { draai: [0, graden, 0] }));
  }
  const midden: Punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const regel = (hoogte: number, dik: number) =>
    plaats.lak(doos([0.14, dik, lengte], [midden[0], y + hoogte, midden[1]], REGEL, { draai: [0, graden, 0] }));
  regel(POORT_M, dicht ? 0.08 : 0.3);
  if (dicht) regel(0.05, 0.1);
}

/** De vier gevels van de hal. Waar buiten een pad aansluit, blijft een doorgang open. */
export function bouwGevels(plaats: Bouwplaats, hal: Halplan, vloer: Vloer, vraag: Vlakvraag, dak: Dakvorm) {
  const dicht = openRanden({ ...vloer, gaten: [] }, vraag)
    .map((rand) => rand.map((punt) => plaats.stelsel.naarLokaal(punt)) as [Punt, Punt]);
  const [[v0, v1], [u0, u1]] = [hal.v, hal.u];
  const hoeken: Punt[] = [[v0, u0], [v1, u0], [v1, u1], [v0, u1]];
  hoeken.forEach((a, i) => {
    for (const stuk of verdeelZijde(a, hoeken[(i + 1) % 4]!, dicht)) glaswand(plaats, stuk, hal.y, dak);
  });
}

/** De naam van het station, groot op de gevel boven een ingang. */
export function hangGevelnaam(plaats: Bouwplaats, { v, u, y, graden }: Ingang, naam: string, dak: Dakvorm) {
  const [breed, hoog] = [Math.min(1500, 280 + naam.length * 54), 128];
  const beeld = plaats.borden.beeld('grote naam', breed, hoog, (stift) => {
    stift.fillStyle = WEGWIJZERBLAUW;
    stift.fillRect(0, 0, breed, hoog);
    stift.fillStyle = '#ffffff';
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.font = `700 96px ${BORDLETTER}`;
    stift.fillText(naam, (breed + 204) / 2, 68, breed - 240);
    stift.translate(28, 30);
    nsLogo('#ffffff')(stift, 176, 68);
  });
  const maat = 1.7;
  const lang = (maat * breed) / hoog;
  const hoek = (graden * Math.PI) / 180;
  const op = (uit: number): Punt => [v + Math.sin(hoek) * uit, u - Math.cos(hoek) * uit];
  const hoogte = Math.min(y + POORT_M + 1.9, dak(v, u) - 1.4);
  const [bak, bord] = [op(0.2), op(0.3)];
  plaats.lak(doos([lang + 0.14, maat + 0.12, 0.16], [bak[0], hoogte, bak[1]], DONKERSTAAL, { draai: [0, 180 - graden, 0] }));
  plaats.borden.hang('boven', beeld, [lang, maat], { x: bord[0], y: hoogte, z: bord[1], graden });
}
