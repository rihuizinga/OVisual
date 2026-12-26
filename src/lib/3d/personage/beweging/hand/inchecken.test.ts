import { describe, expect, test } from 'vitest';
import { ARMHOEK, BOT, POLS } from '../../vorm/skelet';
import { plekVan } from '../botten';
import { maakBeweger, VASTHOUDEN, type Personagehouding } from '../beweger';
import type { Drager } from './drager';

const mens: Drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' };
const uit = new Float32Array(600);
const SEC = 1 / 60;
/** Midden van de telefoon in de hand in rust, zoals hij getekend wordt. */
const [s, c] = [Math.sin(ARMHOEK), Math.cos(ARMHOEK)];
const TELEFOON = [POLS[0] + 0.1 * s - 0.031 * c, POLS[1] - 0.1 * c - 0.031 * s, POLS[2]] as const;
const ver = ([x, y, z]: readonly number[]) => Math.hypot(x! - LEZER.x, y! - LEZER.y, z! - LEZER.z);
const LEZER = { x: 0.45, y: 1.1, z: -10 };

/** Loopt naar de lezer rechts langs de weg toe en erlangs; `hoek` 0 kijkt naar -z. */
function langs(tempo: number, wie = mens) {
  const beweger = maakBeweger(0.3);
  const beelden: { z: number; ver: number; telefoon: number; hand: readonly number[] }[] = [];
  for (let z = -7; z > -12; z -= tempo * SEC) {
    const h: Personagehouding = { x: 0, y: 0, z, hoek: 0, gebaar: 'lopen', snelheid: tempo, lezer: LEZER };
    beweger.beweeg(h, SEC, wie, uit, 0);
    const hand = [...plekVan(BOT.handR, ...TELEFOON)];
    beelden.push({ z, hand, ver: ver(hand), telefoon: beweger.houdt(VASTHOUDEN.telefoon) });
  }
  return beelden;
}

describe('inchecken', () => {
  test.each([
    ['rustig lopen', 1.1, mens],
    ['doorlopen', 1.5, mens],
    ['een kind', 1.1, { ...mens, schaal: 0.75, hoofd: 1.2 }],
  ])('%s: de telefoon komt op de lezer en gaat daarna weg', (_, tempo, wie) => {
    const beelden = langs(tempo, wie);
    const raak = beelden.filter(({ ver }) => ver < 0.03);
    expect(raak.length * SEC).toBeGreaterThan(0.12);
    // Vanaf 0,4 is de telefoon te zien.
    for (const { telefoon } of raak) expect(telefoon).toBeGreaterThan(0.4);
    expect(beelden[0]!.telefoon).toBe(0);
    expect(beelden.at(-1)!.telefoon).toBe(0);
    // De arm schiet niet: gezien vanuit het lijf hooguit 8 cm per beeld.
    const vanafLijf = beelden.map(({ hand: [x, y, diep], z }) => [x!, y!, diep! - z]);
    const schok = vanafLijf.slice(1).map((nu, i) => Math.hypot(...nu.map((v, k) => v - vanafLijf[i]![k]!)));
    expect(Math.max(...schok)).toBeLessThan(0.08);
  });

  test('stilstaand ligt de telefoon er binnen een halve seconde, plat, en daarna gaat de arm vanzelf omlaag', () => {
    const beweger = maakBeweger(0.3);
    const doe = (lezer?: typeof LEZER) =>
      beweger.beweeg({ x: 0.2, y: 0, z: -9.6, hoek: 0, gebaar: 'staan', snelheid: 0, ...(lezer && { lezer }) }, SEC, mens, uit, 0);
    doe();
    for (let i = 0; i < 30; i++) doe(LEZER);
    const [a, b] = [[...plekVan(BOT.handR, ...TELEFOON)], [...plekVan(BOT.handR, TELEFOON[0], TELEFOON[1], TELEFOON[2] + 0.03)]];
    expect(ver(a)).toBeLessThan(0.02);
    expect(Math.abs(a[1]! - b[1]!)).toBeLessThan(0.006);
    for (let i = 0; i < 60; i++) doe(LEZER);
    expect(beweger.houdt(VASTHOUDEN.telefoon)).toBe(0);
  });

  test('wie koffie drinkt, checkt in met links', () => {
    const beweger = maakBeweger(0.3);
    const lezer = { x: -0.25, y: 1.1, z: -0.4 };
    const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
    for (let i = 0; i < 90; i++) beweger.beweeg({ ...h, ...(i > 60 && { lezer }) }, SEC, { ...mens, inHand: 'koffie' }, uit, 0);
    const [x, y, z] = plekVan(BOT.handL, -TELEFOON[0], TELEFOON[1], TELEFOON[2]);
    expect(Math.hypot(x - lezer.x, y - lezer.y, z - lezer.z)).toBeLessThan(0.02);
    expect(beweger.houdt(VASTHOUDEN.koffie)).toBeGreaterThan(0.9);
  });
});
