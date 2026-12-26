import { describe, expect, test } from 'vitest';
import type { Stand } from '../../../wereld/typen';
import { BOT, RUGZAKPLEK } from '../../vorm/skelet';
import { maakBeweger, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import type { Drager } from '../hand/drager';

const SEC = 1 / 60;
const mens: Drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' };
const uit = new Float32Array(600);
const STOEL: Stand = { x: 3, y: 1, z: 5, hoek: 0.7 };
/** Voor een bank, in het gangpad naast een treinstoel, en met de rug ernaartoe. */
const PLEKKEN = [
  ['voor de bank', 0, -0.6, 0],
  ['in het gangpad', 0.9, 0, 0],
  ['in het gangpad, andere kant', -0.9, -0.1, 0],
  ['met het gezicht naar de stoel', 0.2, -0.8, Math.PI],
] as const;

const naast = (opzij: number, diep: number, draai: number): Stand => {
  const [c, s] = [Math.cos(STOEL.hoek), Math.sin(STOEL.hoek)];
  return { x: STOEL.x + c * opzij - s * diep, y: 1, z: STOEL.z + s * opzij + c * diep, hoek: STOEL.hoek + draai };
};

interface Beeld {
  hoofd: number[];
  heup: number[];
  tas: number[];
  voeten: number[][];
}

function speel(wie: Drager) {
  const beweger = maakBeweger(0.3);
  const doe = (h: Stand, gebaar: Personagehouding['gebaar'], sec: number, snelheid = 0): Beeld[] =>
    Array.from({ length: Math.round(sec / SEC) }, () => {
      beweger.beweeg({ ...h, gebaar, snelheid }, SEC, wie, uit, 0);
      return {
        hoofd: [...plekVan(BOT.hoofd, 0, 1.6, 0)],
        heup: [...plekVan(BOT.bekken, 0, 0.95, 0)],
        tas: [...plekVan(BOT.rugzak, ...RUGZAKPLEK)],
        voeten: [BOT.voetL, BOT.voetR].map((voet, i) => [...plekVan(voet, i === 0 ? -0.1 : 0.1, 0.02, 0)]),
      };
    });
  return doe;
}
const ver = (a: number[], b: number[]) => Math.hypot(...a.map((v, k) => v - b[k]!));
const grootste = (beelden: Beeld[], wat: (beeld: Beeld) => number[]) =>
  Math.max(...beelden.slice(1).map((beeld, i) => ver(wat(beeld), wat(beelden[i]!))));
/** Hoeveel een voet verschuift terwijl hij op de vloer staat. */
const glijdt = (beelden: Beeld[]) =>
  Math.max(...beelden.slice(1).flatMap(({ voeten }, i) => voeten.map((nu, v) => {
    const was = beelden[i]!.voeten[v]!;
    return Math.max(nu[1]!, was[1]!) > 1.03 ? 0 : Math.hypot(nu[0]! - was[0]!, nu[2]! - was[2]!);
  })));

describe('plaatsnemen', () => {
  test.each(PLEKKEN)('%s: loopt naar de stoel, gaat zitten en staat weer op, zonder sprong of glijdende voet', (_, opzij, diep, draai) => {
    for (const wie of [mens, { ...mens, schaal: 0.72, hoofd: 1.2 }]) {
      const doe = speel(wie);
      const van = naast(opzij, diep, draai);
      const beelden = [...doe(van, 'staan', 0.5), ...doe(STOEL, 'zitten', 4)];
      const zit = beelden.at(-1)!;
      expect(Math.hypot(zit.heup[0]! - STOEL.x, zit.heup[2]! - STOEL.z)).toBeLessThan(0.12);
      beelden.push(...doe({ ...van, hoek: STOEL.hoek }, 'staan', 4));
      const staat = beelden.at(-1)!;
      expect(Math.hypot(staat.heup[0]! - van.x, staat.heup[2]! - van.z)).toBeLessThan(0.08);
      expect(staat.hoofd[1]! - 1).toBeGreaterThan(1.45 * wie.schaal);
      expect(grootste(beelden, ({ hoofd }) => hoofd)).toBeLessThan(0.05);
      expect(grootste(beelden, ({ voeten }) => voeten[0]!)).toBeLessThan(0.09);
      expect(grootste(beelden, ({ voeten }) => voeten[1]!)).toBeLessThan(0.09);
      expect(glijdt(beelden)).toBeLessThan(0.012);
    }
  });

  test('de rugzak gaat zonder sprong van de rug naar schoot, en weer terug', () => {
    for (const wie of [mens, { ...mens, schaal: 0.72, hoofd: 1.2 }]) {
      const doe = speel({ ...wie, rugzak: true });
      const van = naast(0.9, 0, 0);
      const voorDeStoel = ({ tas }: Beeld) => Math.sin(STOEL.hoek) * (tas[0]! - STOEL.x) - Math.cos(STOEL.hoek) * (tas[2]! - STOEL.z);
      const beelden = [...doe(van, 'staan', 0.5), ...doe(STOEL, 'zitten', 4)];
      expect(voorDeStoel(beelden.at(-1)!)).toBeGreaterThan(0.15);
      expect(beelden.at(-1)!.tas[1]! - 1).toBeGreaterThan(0.6);
      beelden.push(...doe(van, 'staan', 4));
      expect(voorDeStoel(beelden.at(-1)!)).toBeLessThan(-0.1);
      expect(beelden.at(-1)!.tas[1]! - 1).toBeGreaterThan(1.1 * wie.schaal);
      // Hooguit 3,6 meter per seconde: een gewone zwaai met de arm.
      expect(grootste(beelden, ({ tas }) => tas)).toBeLessThan(0.06);
    }
  });

  test('wie meteen wegloopt, is er binnen een seconde weer bij', () => {
    const doe = speel(mens);
    doe(naast(0.9, 0, 0), 'staan', 0.5);
    doe(STOEL, 'zitten', 3);
    let plek = naast(0.9, 0, 0);
    const beelden = Array.from({ length: 60 }, () => {
      plek = { ...plek, z: plek.z - 1.4 * SEC };
      return doe(plek, 'lopen', SEC, 1.4)[0]!;
    });
    const { heup, hoofd } = beelden.at(-1)!;
    expect(Math.hypot(heup[0]! - plek.x, heup[2]! - plek.z)).toBeLessThan(0.12);
    expect(hoofd[1]! - 1).toBeGreaterThan(1.45);
    expect(grootste(beelden, (beeld) => beeld.hoofd)).toBeLessThan(0.16);
  });

  test('wie ver weg wordt neergezet, zit daar meteen op zijn plek', () => {
    const doe = speel(mens);
    doe(STOEL, 'staan', 0.5);
    const [eerste] = doe({ ...STOEL, x: 40 }, 'zitten', 0.1);
    expect(Math.abs(eerste!.heup[0]! - 40)).toBeLessThan(0.4);
  });
});
