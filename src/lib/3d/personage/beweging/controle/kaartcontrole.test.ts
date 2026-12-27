import { describe, expect, test } from 'vitest';
import type { Stand } from '../../../wereld/typen';
import { ARMHOEK, BOT, ELLEBOOG, POLS } from '../../vorm/skelet';
import { plekVan } from '../botten';
import { maakBeweger, type Personagehouding } from '../beweger';
import type { Drager } from '../hand/drager';
import { controleplek, maakKaartcontrole } from './kaartcontrole';

const SEC = 1 / 60;
const uit = new Float32Array(600);
const mens = (schaal = 1): Drager => ({ schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' });
const CONDUCTEUR: Drager = { ...mens(), fluit: true, zijtas: true, ruim: 0.08, bol: 0.02 };
const [s, c] = [Math.sin(ARMHOEK), Math.cos(ARMHOEK)];
const langsArm = (langs: number, af: number) => [POLS[0] + langs * s - af * c, POLS[1] - langs * c - af * s, POLS[2]] as const;
const [TELEFOON, APPARAAT] = [langsArm(0.1, 0.031), langsArm(0.1, 0.024)];
const ver = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

/** Maten uit de trein: het gangpad is 0,36 m half, met stoelen op 0,65 en 1,1 m van het midden. */
const [GANG, STOELEN] = [0.36, [0.65, 1.1, -0.65, -1.1]] as const;

const punten = () => ({
  ding: plekVan(BOT.handR, ...TELEFOON),
  kop: plekVan(BOT.handR, ...APPARAAT),
  hand: plekVan(BOT.handR, ...POLS),
  elleboog: plekVan(BOT.onderarmR, ...ELLEBOOG),
  andere: plekVan(BOT.handL, -POLS[0], POLS[1], POLS[2]),
  andereElleboog: plekVan(BOT.onderarmL, -ELLEBOOG[0], ELLEBOOG[1], ELLEBOOG[2]),
});

/** Speelt een hele controle af; geeft per beeld waar armen en dingen zijn. */
function speel(reiziger: Stand, conducteur: Stand, zit: boolean, schaal = 1, toontVanaf = 0, eigenOgen = false) {
  const [r, k] = [maakBeweger(0.3), maakBeweger(0.6)];
  const controle = maakKaartcontrole(reiziger, conducteur, { zit, schaal, eigenOgen });
  const rust: Personagehouding = { ...reiziger, snelheid: 0, gebaar: zit ? 'zitten' : 'staan' };
  const wacht: Personagehouding = { ...conducteur, snelheid: 0, gebaar: 'staan', scanner: {} };
  for (let i = 0; i < 90; i++) {
    r.beweeg(rust, SEC, mens(schaal), uit, 0);
    k.beweeg(wacht, SEC, CONDUCTEUR, uit, 0);
  }
  return Array.from({ length: 330 }, (_, i) => {
    const beeld = controle.volg(SEC, i * SEC >= toontVanaf);
    r.beweeg({ ...rust, ...beeld.reiziger }, SEC, mens(schaal), uit, 0);
    const van = { ...punten(), wat: r.controleert() };
    k.beweeg({ ...wacht, ...beeld.conducteur }, SEC, CONDUCTEUR, uit, 0);
    const { x, y, z } = beeld.reiziger.kaart?.bij ?? { x: NaN, y: NaN, z: NaN };
    return { reiziger: van, conducteur: { ...punten(), wat: k.controleert() }, bij: [x, y, z], piept: beeld.piept, klaar: beeld.klaar };
  });
}
const zittend = (x: number, schaal = 1, vanaf = 0) => {
  const plek = { x, y: 0, z: 0, hoek: 0 };
  return speel(plek, controleplek(plek, -x), true, schaal, vanaf);
};
const staand = () => speel({ x: 0.3, y: 0, z: 0.65, hoek: -0.6 }, { x: -0.35, y: 0, z: 0, hoek: 2.4 }, false);

const GEVALLEN: [string, () => ReturnType<typeof speel>][] = [
  ...STOELEN.map((x): [string, () => ReturnType<typeof speel>] => [`stoel op ${x}`, () => zittend(x)]),
  ['een kind', () => zittend(0.65, 0.75)],
  ['staand', staand],
];

describe.each(GEVALLEN)('kaartcontrole, %s', (_, maak) => {
  const beelden = maak();

  test('het kaartje en het apparaat komen bij elkaar als het piept', () => {
    const piep = beelden.filter(({ piept }) => piept);
    expect(piep).toHaveLength(1);
    const { reiziger, conducteur, bij } = piep[0]!;
    expect(reiziger.wat).toBe('telefoon');
    expect(conducteur.wat).toBe('scanner');
    expect(ver(reiziger.ding, bij)).toBeLessThan(0.03);
    expect(ver(conducteur.kop, bij)).toBeGreaterThan(0.14);
    expect(ver(conducteur.kop, bij)).toBeLessThan(0.24);
  });

  test('de telefoon komt uit de zak en gaat er weer in', () => {
    const rij = beelden.map(({ reiziger }) => reiziger.wat).filter((wat, i, alle) => wat !== alle[i - 1]);
    expect(rij).toEqual([null, 'leeg', 'telefoon', 'leeg', null]);
    expect(beelden.at(-1)!.klaar).toBe(true);
  });

  test('de armen schieten niet', () => {
    for (let i = 1; i < beelden.length; i++) {
      expect(ver(beelden[i]!.reiziger.hand, beelden[i - 1]!.reiziger.hand)).toBeLessThan(0.06);
      expect(ver(beelden[i]!.conducteur.hand, beelden[i - 1]!.conducteur.hand)).toBeLessThan(0.06);
    }
  });
});

test.each(STOELEN)('stoel op %f: niemand gaat door de buurman of de stoel ervoor', (x) => {
  for (const { reiziger, conducteur } of zittend(x)) {
    for (const [px, py, pz] of [conducteur.hand, conducteur.elleboog, conducteur.kop]) {
      // Voorbij het gangpad blijft de arm voor de borst, boven de schoot en achter de rug van de stoel ervoor.
      if (Math.abs(px) < GANG) continue;
      expect(pz).toBeLessThan(-0.24);
      expect(pz).toBeGreaterThan(-0.6);
      expect(py).toBeGreaterThan(0.75);
    }
    expect(Math.abs(reiziger.elleboog[0] - x)).toBeLessThan(0.36);
    expect(reiziger.ding[2]).toBeGreaterThan(-0.56);
  }
});

test('met het apparaat in de hand loopt een conducteur door het gangpad zonder de stoelen te raken', () => {
  const beweger = maakBeweger(0.6);
  let breed = 0;
  for (let i = 0; i < 400; i++) {
    const h: Personagehouding = { x: 0, y: 0, z: -i * SEC * 1.1, hoek: 0, snelheid: 1.1, gebaar: 'lopen', scanner: {} };
    beweger.beweeg(h, SEC, CONDUCTEUR, uit, 0);
    const { hand, elleboog, andere, andereElleboog } = punten();
    if (i > 40) for (const [x] of [hand, elleboog, andere, andereElleboog]) breed = Math.max(breed, Math.abs(x));
  }
  // Met nog een mouw eromheen.
  expect(breed + 0.05).toBeLessThan(GANG);
});

test('de conducteur wacht tot een speler zijn kaartje laat zien', () => {
  const beelden = zittend(0.65, 1, 2);
  expect(beelden.findIndex(({ piept }) => piept) * SEC).toBeGreaterThan(3.5);
  for (const { reiziger } of beelden.slice(0, 115)) expect(reiziger.wat).toBeNull();
});

test.each([0.65, -1.1])('in een trein die rijdt en draait gaat het net zo als in een trein die stilstaat (stoel op %f)', (x) => {
  const stil = { x, y: 0, z: 0, hoek: 0 };
  const naast = controleplek(stil, -x);
  let tijd = 0;
  /** De trein rijdt 40 m/s en maakt een bocht. */
  const inTrein = (plek: Stand): Stand => {
    const [draai, weg] = [0.05 * tijd, 40 * tijd];
    const [cos, sin] = [Math.cos(draai), Math.sin(draai)];
    return { x: weg + cos * plek.x - sin * plek.z, y: 0, z: sin * plek.x + cos * plek.z, hoek: plek.hoek + draai };
  };
  const terug = ([px, py, pz]: readonly number[]) => {
    const [cos, sin, dx] = [Math.cos(0.05 * tijd), Math.sin(0.05 * tijd), px! - 40 * tijd];
    return [cos * dx + sin * pz!, py!, -sin * dx + cos * pz!];
  };
  const maak = (rijdt: boolean) => {
    const plek = (wie: Stand) => () => (rijdt ? inTrein(wie) : wie);
    const [r, k] = [maakBeweger(0.3), maakBeweger(0.6)];
    const controle = maakKaartcontrole(plek(stil), plek(naast), { zit: true });
    tijd = 0;
    return Array.from({ length: 420 }, (_, i) => {
      tijd = i * SEC;
      const beeld = i < 90 ? null : controle.volg(SEC);
      r.beweeg({ ...plek(stil)(), snelheid: 0, gebaar: 'zitten', ...beeld?.reiziger }, SEC, mens(), uit, 0);
      const ding = [...punten().ding];
      k.beweeg({ ...plek(naast)(), snelheid: 0, gebaar: 'staan', scanner: {}, ...beeld?.conducteur }, SEC, CONDUCTEUR, uit, 0);
      return [ding, [...punten().kop]].map((p) => (rijdt ? terug(p) : p));
    });
  };
  const [vast, rijdend] = [maak(false), maak(true)];
  rijdend.forEach((beeld, i) => beeld.forEach((p, wie) => expect(ver(p, vast[i]![wie]!)).toBeLessThan(0.03)));
});

/** Jij zit; de conducteur staat een stap verder in het gangpad en kijkt je aan. Je ogen zitten op 1,18 m. */
describe.each([[0.65], [1.1], [-0.65], [-1.1]])('door je eigen ogen, stoel op %f', (x) => {
  const jij = { x, y: 0, z: 0, hoek: 0 };
  const hij = { x: 0, y: 0, z: -0.97, hoek: Math.atan2(x, -0.97) };
  const beelden = speel(jij, hij, true, 1, 0, true);
  const lang = Math.hypot(x, 0.97);
  /** Hoe ver een punt van jouw kijklijn af ligt, en hoe ver vooruit. */
  const vanLijn = ([px, , pz]: readonly number[]) => Math.abs((px! - x) * 0.97 - pz! * x) / lang;

  test('je pas ligt voor je en het apparaat komt er laag naartoe', () => {
    const { reiziger, conducteur, bij } = beelden.find(({ piept }) => piept)!;
    expect(ver(reiziger.ding, bij)).toBeLessThan(0.05);
    expect(vanLijn(conducteur.kop)).toBeLessThan(0.12);
    // Onder je ogen, dus nooit voor het gezicht.
    expect(conducteur.kop[1]).toBeLessThan(1.15);
  });
});
