import { expect, test } from 'vitest';
import type * as THREE from 'three';
import { proefdeel, PROEFTREINEN } from '../../../trein/plan/proeftrein';
import { onderdeel } from '../../onderdelen';
import { BOTBLAD } from '../../tekening/bladen';
import { DEEL } from '../../vorm/stof';
import { maakBeweger, type Personagehouding } from '../beweger';
import { BOTMAAT } from '../gewrichten';
import { tafelVoor } from './tafel';

const uit = new Float32Array(BOTBLAD.breedte * 4);
const SEC = 1 / 30;

/** Alle punten van een kledingstuk, zoals ze nu in beeld staan. */
function punten(naam: string): [number, number, number][] {
  const vorm = onderdeel(naam);
  const [plek, bot, deel, soort] = ['position', 'bot', 'gewicht', 'soort'].map((n) => vorm.getAttribute(n)) as THREE.BufferAttribute[];
  return Array.from({ length: plek!.count }, (_, i) => i).filter((i) => soort!.getY(i) === DEEL.altijd).map((i) => {
    const p: [number, number, number] = [0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const [mee, b] = [deel!.getComponent(i, k), bot!.getComponent(i, k) * BOTMAAT];
      if (mee === 0) continue;
      for (let r = 0; r < 3; r++) {
        const rij = b + r * 4;
        p[r]! += mee * (uit[rij]! * plek!.getX(i) + uit[rij + 1]! * plek!.getY(i) + uit[rij + 2]! * plek!.getZ(i) + uit[rij + 3]!);
      }
    }
    return p;
  });
}

function zit(h: Partial<Personagehouding>, schaal: number, sec = 3) {
  const beweger = maakBeweger(0.4);
  const drager = { schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  for (let t = 0; t < sec; t += SEC) {
    beweger.beweeg({ x: 0, y: 0, z: 0, hoek: 0, gebaar: 'zitten', zit: true, snelheid: 0, ...h }, SEC, drager, uit, 0);
  }
}

test.each([0.98, 1, 1.12])('wie zit heeft de voeten op de vloer en de benen op het kussen (maat %s)', (schaal) => {
  zit({}, schaal);
  const zool = Math.min(...punten('schoen:sneakers').map(([, y]) => y));
  expect(Math.abs(zool)).toBeLessThan(0.012);
  const opKussen = punten('onder:jeans').filter(([x, , z]) => Math.abs(x) < 0.2 && z > -0.15 && z < 0.12);
  const zitvlak = Math.min(...opKussen.map(([, y]) => y));
  expect(zitvlak).toBeGreaterThan(0.42);
  expect(zitvlak).toBeLessThan(0.46);
});

const HOUDINGEN: Partial<Personagehouding>[] = [
  {}, { gebaar: 'telefoon' }, { gebaar: 'koffie' }, { gebaar: 'praten' },
  { doet: { wat: 'lezen' } }, { doet: { wat: 'raam', raam: 1 } }, { doet: { wat: 'raam', raam: -1 } },
  { doet: { wat: 'dommelen', raam: 1 } },
];
const TAFELS = [0.9, 1, 1.12].flatMap((schaal) => [0.2, 0.3, 0.4].map((rand) => [schaal, rand] as const));
test.each(TAFELS)(
  'geen hand gaat door het tafelblad (maat %s, rand op %s m)',
  (schaal, rand) => {
    const tafel = { hoog: 0.715, rand, links: true, rechts: true };
    for (const houding of HOUDINGEN) {
      zit({ ...houding, tafel }, schaal);
      const erin = punten('huid').filter(([, y, z]) => z < -rand - 0.015 && y > 0.69 && y < 0.706);
      expect(erin.length, JSON.stringify(houding)).toBe(0);
    }
  },
);

test.each(PROEFTREINEN)('vindt in %s de tafels, met de armen aan de goede kant', (type) => {
  const { stoelen, tafels } = proefdeel(type).plan;
  const aanTafel = stoelen.map((stoel) => ({ stoel, tafel: tafelVoor(stoel, tafels, 0.07) })).filter(({ tafel }) => tafel);
  expect(aanTafel.length).toBeGreaterThan(10);
  for (const { stoel, tafel } of aanTafel) {
    expect(tafel!.hoog).toBeCloseTo(0.715, 2);
    // Een smalle tafel hangt aan de wand: alleen de arm bij het raam ligt erop.
    if (tafel!.links === tafel!.rechts) continue;
    expect(tafel!.rechts).toBe(stoel.opzij * stoel.kijk[0] > 0);
  }
});
