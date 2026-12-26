import { describe, expect, test } from 'vitest';
import type * as THREE from 'three';
import { maakDrager } from '../../kleurenblad';
import { kiesOnderdelen, onderdeel } from '../../onderdelen';
import { STANDAARD, type Uiterlijk } from '../../uiterlijk';
import { BAL_Z, BOT, HIEL_Z, KNOKKELS } from '../../vorm/skelet';
import { maakBeweger } from '../beweger';
import { plekVan, schrijfBotten } from '../botten';
import { SPRONG, springOver, VERDER_MS } from './baan';

const SEC = 1 / 60;
/** Hoogte en halve diepte van het poortje. */
const [HOOG, HALF] = [1.1, 0.15];
const uit = new Float32Array(600);
const botten = new Float32Array(36 * 12);

type Kijk = (t: number) => void;
/** Loopt aan, springt en loopt door; `begin` 0 staat eerst stil. Kijkt langs -z, met het poortje op z = 0. */
function spring(u: Uiterlijk, eigen: number, aanloop: number, begin: number, kijk: Kijk) {
  const beweger = maakBeweger(eigen);
  const drager = maakDrager(u);
  const zet = (ver: number, snelheid: number, t: number) => {
    const sprong = t >= 0 && t < 1 ? { voortgang: t, midden: { x: 0, z: 0 }, hoog: HOOG } : undefined;
    const gebaar = snelheid > 0 ? 'lopen' : 'staan';
    beweger.beweeg({ x: 0, y: 0, z: -ver, hoek: 0, gebaar, snelheid, sprong }, SEC, drager, uit, 0);
  };
  for (let i = aanloop; i > 0; i--) zet(-SPRONG.voor - i * SEC * begin, begin, -1);
  let vorig = -SPRONG.voor;
  for (let t = 0; t < 1.4; t += SEC / SPRONG.duur) {
    const ver = t <= 1 ? springOver(t, begin) : SPRONG.na + (t - 1) * SPRONG.duur * VERDER_MS;
    zet(ver, Math.max(0.1, (ver - vorig) / SEC), t);
    kijk(t);
    vorig = ver;
  }
}

/** Het laagste punt boven het poortje van alles wat iemand aanheeft. */
function laagste(vorm: THREE.BufferGeometry, overslaan: (bot: number) => boolean): number {
  const [plek, bot, deel] = ['position', 'bot', 'gewicht'].map((naam) => vorm.getAttribute(naam)!);
  let laag = Infinity;
  for (let i = 0; i < plek!.count; i += 3) {
    if (overslaan(bot!.getX(i))) continue;
    let [y, z] = [0, 0];
    for (let k = 0; k < 4; k++) {
      const w = deel!.getComponent(i, k);
      if (w === 0) continue;
      const b = bot!.getComponent(i, k) * 12;
      const op = (r: number) => {
        const [bx, by, bz, los] = botten.subarray(b + r, b + r + 4);
        return bx! * plek!.getX(i) + by! * plek!.getY(i) + bz! * plek!.getZ(i) + los!;
      };
      y += w * op(4);
      z += w * op(8);
    }
    if (Math.abs(z) < HALF && y < laag) laag = y;
  }
  return laag;
}

const met = (wijzig: (u: Uiterlijk) => void) => {
  const u = structuredClone(STANDAARD);
  wijzig(u);
  return u;
};
const MENSEN: [string, Uiterlijk][] = [
  ['gewoon', STANDAARD],
  [
    'klein, mantel en schoudertas',
    met((u) => {
      u.lijf.lengte = 1.55;
      u.kleding.jas.soort = 'mantel';
      u.accessoires.tas.soort = 'schoudertas';
    }),
  ],
  [
    'lang, regenjas en draagtas',
    met((u) => {
      u.lijf.lengte = 1.95;
      u.kleding.jas.soort = 'regenjas';
      u.accessoires.tas.soort = 'draagtas';
    }),
  ],
  [
    'winterjas, rok en heuptas',
    met((u) => {
      u.kleding.jas.soort = 'winterjas';
      u.kleding.onder.soort = 'langerok';
      u.accessoires.tas.soort = 'heuptas';
    }),
  ],
];

test('begint en eindigt zo hard als iemand loopt', () => {
  expect(springOver(0)).toBe(-SPRONG.voor);
  expect(springOver(1)).toBeCloseTo(SPRONG.na, 6);
  expect(springOver(1, 0)).toBeCloseTo(SPRONG.na, 6);
  expect((springOver(0.01) - springOver(0)) / 0.01 / SPRONG.duur).toBeCloseTo(VERDER_MS, 1);
  expect((springOver(1) - springOver(0.99)) / 0.01 / SPRONG.duur).toBeCloseTo(VERDER_MS, 1);
});

/** Op verschillende momenten in de pas, en vanuit stilstand. */
const BEGIN = [[60, VERDER_MS], [67, VERDER_MS], [75, VERDER_MS], [83, VERDER_MS], [30, 0]] as const;
const ARM = new Set<number>([BOT.elleboogL, BOT.onderarmL, BOT.handL, BOT.vingersL, BOT.vingertopL, BOT.duimL]);
const LOS = new Set<number>([BOT.koffer, BOT.stok]);

describe.each(MENSEN)('%s', (_, u) => {
  test('blijft met alles wat hij aanheeft boven het deurtje, van dichtbij en van ver', () => {
    const vormen = [...kiesOnderdelen(u), 'midden', 'verweg'].map((naam) => [naam, onderdeel(naam)] as const);
    for (const eigen of [0.1, 0.6]) for (const [aanloop, tempo] of BEGIN) {
      spring(u, eigen, aanloop, tempo, (t) => {
        schrijfBotten(botten, 0);
        for (const [naam, vorm] of vormen) {
          expect(laagste(vorm, (bot) => LOS.has(bot) || ARM.has(bot)), `${naam} op ${t.toFixed(2)}`).toBeGreaterThan(HOOG);
          // De hand steunt op de rand en mag die dus raken.
          expect(laagste(vorm, (bot) => !ARM.has(bot)), `arm, ${naam} op ${t.toFixed(2)}`).toBeGreaterThan(HOOG - 0.035);
        }
      });
    }
  });

  test('een voet op de grond schuift niet en zakt er niet doorheen', () => {
    for (const eigen of [0.1, 0.35, 0.6, 0.85]) for (const [aanloop, tempo] of BEGIN) {
      const vorige: (readonly number[] | null)[] = [null, null];
      spring(u, eigen, aanloop, tempo, (t) => {
        for (const [kant, bot] of [BOT.voetL, BOT.voetR].entries()) {
          const x = kant === 0 ? -0.09 : 0.09;
          const [bal, hiel] = [plekVan(bot, x, 0, BAL_Z), plekVan(bot, x, 0, HIEL_Z)];
          const nu = bal[1] < hiel[1] ? [...bal, 0] : [...hiel, 1];
          const was = vorige[kant];
          expect(nu[1], `${t.toFixed(2)}`).toBeGreaterThan(-0.002);
          if (was && nu[1]! < 0.003 && was[1]! < 0.003 && nu[3] === was[3]) {
            expect(Math.hypot(nu[0]! - was[0]!, nu[2]! - was[2]!), `${t.toFixed(2)}`).toBeLessThan(0.008);
          }
          vorige[kant] = nu;
        }
      });
    }
  });

  test('de hand blijft op dezelfde plek op het deurtje, en niets schokt', () => {
    for (const [aanloop, tempo] of BEGIN) {
      let [hand, heup, stap]: [number[] | null, number[] | null, number[] | null] = [null, null, null];
      spring(u, 0.35, aanloop, tempo, (t) => {
        const nu = [...plekVan(BOT.handL, -KNOKKELS[0], KNOKKELS[1], KNOKKELS[2])];
        if (t > 0.45 && t < 0.62) {
          if (hand) expect(Math.hypot(...nu.map((x, k) => x - hand![k]!)), `${t.toFixed(2)}`).toBeLessThan(0.008);
          hand = nu;
        }
        const hier = [...plekVan(BOT.bekken, 0, 0.97, 0)];
        const verder = heup ? hier.map((x, k) => x - heup![k]!) : null;
        if (verder && stap) expect(Math.hypot(...verder.map((x, k) => x - stap![k]!)), `${t.toFixed(2)}`).toBeLessThan(0.035);
        [heup, stap] = [hier, verder];
      });
    }
  });
});
