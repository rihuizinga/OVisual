import { expect, test } from 'vitest';
import type { Gebaar, Houding } from '../../wereld/typen';
import { BAL_Z, BOT, HEUP, HIEL_Z } from '../vorm/skelet';
import { maakBeweger } from './beweger';
import type { Drager } from './hand/drager';
import { plekVan } from './botten';
import { schrede } from './lopen/tempo';

const drager: Drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' };
const uit = new Float32Array(600);
const SEC = 1 / 120;
type Plek = readonly [number, number, number];

/** Hiel en bal van beide voeten, zoals ze nu in de wereld staan. */
const steunpunten = (): Plek[] =>
  (
    [
      [BOT.voetL, -HEUP[0]],
      [BOT.voetR, HEUP[0]],
    ] as const
  ).flatMap(([voet, x]) => [plekVan(voet, x, 0, HIEL_Z), plekVan(voet, x, 0, BAL_Z)]);

/** Laat iemand lopen en meet hoe ver een steunpunt dat de grond raakt per beeld wegglijdt. */
function meet(snelheid: number, { helling = 0, schaal = 1 } = {}) {
  const beweger = maakBeweger(0.3);
  const h: Houding = { x: 0, y: 0, z: 0, hoek: 0.7, gebaar: 'lopen', snelheid };
  const [vx, vz] = [Math.sin(h.hoek), -Math.cos(h.hoek)];
  const begin: (Plek | null)[] = [null, null, null, null];
  let [glijdt, laagste, stappen] = [0, 1, 0];
  for (let i = 0; i < 1200; i++) {
    h.x += vx * snelheid * SEC;
    h.z += vz * snelheid * SEC;
    h.y += helling * snelheid * SEC;
    beweger.beweeg(h, SEC, { ...drager, schaal }, uit, 0);
    if (i < 400) continue;
    steunpunten().forEach((p, n) => {
      const hoogte = p[1] - h.y - helling * ((p[0] - h.x) * vx + (p[2] - h.z) * vz);
      laagste = Math.min(laagste, hoogte);
      if (hoogte > 0.002 * schaal) {
        begin[n] = null;
        return;
      }
      if (begin[n]) glijdt = Math.max(glijdt, Math.hypot(p[0] - begin[n][0], p[2] - begin[n][2]));
      else {
        begin[n] = p;
        stappen++;
      }
    });
  }
  return { glijdt, laagste, stappen };
}

test.each([0.6, 1, 1.4, 1.8, 3, 4.5])('voeten glijden niet bij %s meter per seconde', (snelheid) => {
  const { glijdt, laagste, stappen } = meet(snelheid);
  expect(stappen).toBeGreaterThan(8);
  expect(glijdt).toBeLessThan(0.015);
  expect(laagste).toBeGreaterThan(-0.015);
});

test('ook een kind zet zijn voeten stil neer', () => {
  expect(meet(1.1, { schaal: 0.68 }).glijdt).toBeLessThan(0.015);
});

/** Op een trap staat een voet vlak op een trede; dan moet er steeds een steunpunt zijn dat in de wereld stilstaat. */
test.each([0.55, -0.55])('op de trap staat altijd één voet stil (helling %s)', (helling) => {
  const beweger = maakBeweger(0.3);
  const h: Houding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen', snelheid: 0.7 };
  let vorige: Plek[] = [];
  let [ergste, samen, sprong] = [0, 0, 0];
  for (let i = 0; i < 1200; i++) {
    h.z -= h.snelheid * SEC;
    h.y += helling * h.snelheid * SEC;
    beweger.beweeg(h, SEC, drager, uit, 0);
    const nu = steunpunten();
    if (i > 400) {
      const stilste = Math.min(...nu.map((p, n) => Math.hypot(...p.map((v, k) => v - vorige[n]![k]!))));
      ergste = Math.max(ergste, stilste);
      samen += stilste;
      sprong = Math.max(sprong, ...nu.map((p, n) => Math.hypot(...p.map((v, k) => v - vorige[n]![k]!)) / SEC));
    }
    vorige = nu;
  }
  // Hooguit twee millimeter per beeld, en over bijna zeven seconden lopen samen hooguit drie centimeter.
  expect(ergste).toBeLessThan(0.002);
  expect(samen).toBeLessThan(0.03);
  // Een voet die in één beeld verspringt, haalt tientallen meters per seconde.
  expect(sprong).toBeLessThan(5);
});

test('paslengte en tempo horen bij elkaar, zoals bij echte mensen', () => {
  const stappenPerMinuut = (snelheid: number) => (snelheid / schrede(snelheid)) * 120;
  expect(stappenPerMinuut(1.4)).toBeGreaterThan(100);
  expect(stappenPerMinuut(1.4)).toBeLessThan(125);
  expect(stappenPerMinuut(3.5)).toBeGreaterThan(145);
  expect(stappenPerMinuut(3.5)).toBeLessThan(190);
});

test('van het ene gebaar naar het andere gaat vloeiend', () => {
  const beweger = maakBeweger(0.6);
  const gebaren: Gebaar[] = ['staan', 'zwaaien', 'zitten', 'telefoon', 'vliegen', 'koffie', 'praten'];
  const h: Houding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
  let vorige: Plek | null = null;
  let sprong = 0;
  for (let i = 0; i < gebaren.length * 120; i++) {
    h.gebaar = gebaren[Math.floor(i / 120)]!;
    beweger.beweeg(h, SEC, drager, uit, 0);
    const hand = plekVan(BOT.handR, 0.3, 0.9, 0);
    if (vorige) sprong = Math.max(sprong, Math.hypot(hand[0] - vorige[0], hand[1] - vorige[1], hand[2] - vorige[2]));
    vorige = hand;
  }
  // Een hand mag hooguit een meter of twaalf per seconde: snel, maar geen sprong.
  expect(sprong).toBeLessThan(0.1);
});

test('de fluit komt bij de mond en gaat daarna weer omlaag', () => {
  const beweger = maakBeweger(0.2);
  const h: Houding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'zwaaien', snelheid: 0 };
  const doe = (sec: number) => {
    for (let t = 0; t < sec; t += SEC) beweger.beweeg(h, SEC, { ...drager, fluit: true }, uit, 0);
    return Math.hypot(...plekVan(BOT.handR, 0.29, 0.8, 0).map((v, k) => v - plekVan(BOT.hoofd, 0, 1.5875, -0.1)[k]!));
  };
  expect(doe(2)).toBeLessThan(0.16);
  h.gebaar = 'fluiten';
  expect(doe(1)).toBeLessThan(0.16);
  h.gebaar = 'staan';
  expect(doe(1.5)).toBeGreaterThan(0.5);
});

test('gaan zitten duurt ruim een seconde, met de romp eerst naar voren en zonder te vallen', () => {
  const beweger = maakBeweger(0.3);
  const h: Houding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
  beweger.beweeg(h, SEC, drager, uit, 0);
  h.gebaar = 'zitten';
  const heup = () => plekVan(BOT.bekken, 0, 0.97, 0);
  const romp = () => {
    const [onder, boven] = [heup(), plekVan(BOT.borst, 0, 1.4, 0.012)];
    return Math.atan2(onder[2] - boven[2], boven[1] - onder[1]);
  };
  let [klaar, scheefst, snelst] = [0, 0, 0];
  let vorige = heup()[1];
  for (let i = 0; i < 240; i++) {
    beweger.beweeg(h, SEC, drager, uit, 0);
    const nu = heup()[1];
    if (Math.abs(nu - vorige) > 1e-4) klaar = (i + 1) * SEC;
    snelst = Math.max(snelst, (vorige - nu) / SEC);
    scheefst = Math.max(scheefst, romp());
    vorige = nu;
  }
  expect(klaar).toBeGreaterThan(0.9);
  expect(klaar).toBeLessThan(1.2);
  expect(scheefst).toBeGreaterThan(0.5);
  expect(scheefst).toBeLessThan(0.8);
  // Vallen zou op het eind bijna drie meter per seconde zijn.
  expect(snelst).toBeLessThan(1.3);
});

test('stoppen gaat met een laatste stap: steeds één voet stil, en na een halve seconde sta je', () => {
  for (let wanneer = 200; wanneer < 330; wanneer += 13) {
    const beweger = maakBeweger(0.3);
    const h: Houding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen', snelheid: 1.4 };
    let vorige: Plek[] = [];
    let ergste = 0;
    for (let i = 0; i < wanneer + 72; i++) {
      if (i === wanneer) [h.gebaar, h.snelheid] = ['staan', 0];
      h.z -= h.snelheid * SEC;
      beweger.beweeg(h, SEC, drager, uit, 0);
      const nu = steunpunten();
      if (i > wanneer) ergste = Math.max(ergste, Math.min(...nu.map((p, n) => Math.hypot(...p.map((v, k) => v - vorige[n]![k]!)))));
      vorige = nu;
    }
    expect(ergste).toBeLessThan(0.002);
    for (const voet of [vorige[0]!, vorige[2]!]) expect(Math.abs(voet[2] - h.z)).toBeLessThan(0.12);
  }
});
