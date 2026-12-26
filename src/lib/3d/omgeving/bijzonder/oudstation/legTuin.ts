import type { Punt } from '../../../spoor/spoorpad';
import { ligtOp } from '../../straat/kaart/zoekGrond';
import { legBalk, legVierhoek, legVlak, legZijkant, type Bak, type Plek } from '../stationsplein/bak';
import { DWARS } from './maten';
import { legOpgang, maakOpgangen } from './opgang';
import { langsGebouw, PARASOLS, PERGOLA, spanten, tafels, TUIN_HOOG_M, TUINHOOGTE, ZITRANDEN, type Tuin } from './tuin';

const op = ([x, z]: Punt, y: number): Plek => [x, y, z];

/** Zet alles wat na `begin` is getekend zoveel hoger. */
function til(bak: Bak, begin: number, hoog: number) {
  for (let i = begin + 1; i < bak.plek.length; i += 3) bak.plek[i]! += hoog;
}

/** Roestbruine stalen rand; waar twee vakken aan elkaar liggen, staat er geen. Bij een bank ligt er hout op de rand. */
function legRand(bak: Bak, { hoek: [hx, hz], bedden }: Tuin, nummer: number, voet: number) {
  const ring = bedden[nummer]![0]!;
  const { rand } = TUINHOOGTE;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    const ver = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (ver < 0.05) return;
    const midden: Punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const [nx, nz] = [(-(b[1] - a[1]) / ver) * 0.15, ((b[0] - a[0]) / ver) * 0.15];
    const zijden = [1, -1].map((kant): Punt => [midden[0] + nx * kant, midden[1] + nz * kant]);
    if (bedden.some((bed, j) => j !== nummer && zijden.some((plek) => ligtOp(plek, bed)))) return;
    legBalk(bak, op(a, rand / 2), op(b, rand / 2), [0.05, rand], 'roest');
    if (voet < 0) legBalk(bak, op(a, voet / 2), op(b, voet / 2), [0.05, -voet], 'beton');
    const dichtbij = ZITRANDEN.some(([x, z]) => Math.hypot(hx + x - midden[0], hz + z - midden[1]) < 1.6);
    if (dichtbij) legBalk(bak, op(a, rand + 0.04), op(b, rand + 0.04), [0.5, 0.08], 'hout');
  });
}

/** Stalen portalen met een ligger langs beide kanten. */
function legPergola(bak: Bak, hoek: Punt, grond: number) {
  const { hoog } = PERGOLA;
  const rij = spanten(hoek);
  rij.forEach(({ buiten, binnen }, i) => {
    for (const voet of [buiten, binnen]) legBalk(bak, op(voet, grond), op(voet, hoog), [0.14, 0.14], 'grijs');
    legBalk(bak, op(buiten, hoog - 0.09), op(binnen, hoog - 0.09), [0.12, 0.18], 'grijs');
    const vorige = rij[i - 1];
    if (!vorige) return;
    for (const [van, naar] of [[vorige.buiten, buiten], [vorige.binnen, binnen]] as const) {
      legBalk(bak, op(van, hoog - 0.06), op(naar, hoog - 0.06), [0.08, 0.12], 'grijs');
    }
  });
}

/** Vierkante parasol met een punt, twee tafels en rieten stoelen eromheen. Dicht hangt het doek smal om de paal. */
function legParasol(bak: Bak, hoek: Punt, plek: Punt, dicht: boolean) {
  const [x, z] = [hoek[0] + plek[0], hoek[1] + plek[1]];
  const wijs = (langs: number, dwars: number, y: number) => op(langsGebouw([x, z], langs, dwars), y);
  legBalk(bak, [x, 0, z], [x, 2.9, z], [0.07, 0.07], 'grijs');
  const top: Plek = [x, 3, z];
  const [half, rand] = dicht ? [0.17, 1.15] : [1.75, 2.45];
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) {
    const [van, naar] = [wijs(a[0] * half, a[1] * half, rand), wijs(b[0] * half, b[1] * half, rand)];
    for (const kant of [1, -1]) legVierhoek(bak, [van, naar, top, top], 'doek', [(a[0] + b[0]) * kant, kant, (a[1] + b[1]) * kant]);
  }
  for (const [tx, tz] of tafels(hoek, plek)) {
    legBalk(bak, [tx, 0, tz], [tx, 0.72, tz], [0.08, 0.08], 'staal');
    legBalk(bak, [tx - 0.38, 0.74, tz], [tx + 0.38, 0.74, tz], [0.76, 0.04], 'hout');
    for (const kant of [1, -1]) {
      const zit = (ver: number, y: number): Plek => [tx + DWARS[0] * ver * kant, y, tz + DWARS[1] * ver * kant];
      legBalk(bak, zit(0.55, 0.24), zit(1, 0.24), [0.48, 0.44], 'riet');
      legBalk(bak, zit(0.96, 0.62), zit(1.04, 0.62), [0.52, 0.5], 'riet');
    }
  }
}

/** Plantvakken, lichtkoepels, pergola en terras achter het oude station. Van november tot en met februari zijn de parasols dicht. */
export function legTuin(bak: Bak, tuin: Tuin, maand: number, hoog = TUIN_HOOG_M) {
  const begin = bak.plek.length;
  tuin.bedden.forEach((ringen, nummer) => {
    legVlak(bak, ringen, 'grond', TUINHOOGTE.grond);
    legRand(bak, tuin, nummer, -hoog);
  });
  for (const koepel of tuin.koepels) {
    legVlak(bak, koepel, 'melkglas', TUINHOOGTE.koepel);
    legZijkant(bak, koepel, 'staal', 0, TUINHOOGTE.koepel);
  }
  legPergola(bak, tuin.hoek, -hoog);
  for (const plek of PARASOLS) legParasol(bak, tuin.hoek, plek, maand >= 10 || maand <= 1);
  if (!hoog) return;
  for (const [soort, delen] of [['grind', tuin.grind], ['steenpad', tuin.natuursteen]] as const) {
    for (const { ringen } of delen) {
      legVlak(bak, ringen, soort, 0);
      legZijkant(bak, ringen.slice(0, 1), 'beton', -hoog, 0);
    }
  }
  til(bak, begin, hoog);
  for (const opgang of maakOpgangen(tuin, hoog)) legOpgang(bak, opgang);
}
