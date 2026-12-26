import { expect, test } from 'vitest';
import { bakgrenzen, leesTreinvorm } from './treinvorm';

/** Tekent een trein van 200 bij 100 pixels met een schuine neus en een stroomafnemer. */
function tekening() {
  const [width, height] = [200, 100];
  const data = new Uint8ClampedArray(width * height * 4);
  const vul = (x: number, y: number) => { data[(y * width + x) * 4 + 3] = 255; };
  for (let x = 0; x < width; x++) {
    const rand = Math.min(x, width - 1 - x);
    for (let y = Math.max(20, 50 - rand); y < 80; y++) vul(x, y);
  }
  for (let y = 0; y < 20; y++) vul(100, y);
  return { width, height, data };
}

test('leest dak, neus en vloer uit de tekening', () => {
  const vorm = leesTreinvorm(tekening());
  expect(vorm.boven[0]).toBe(50);
  expect(vorm.boven[10]).toBe(40);
  expect(vorm.boven[60]).toBe(20);
  expect(vorm.vloer).toBe(79);
  expect(vorm.symmetrisch).toBe(true);
});

test('negeert de stroomafnemer', () => {
  expect(leesTreinvorm(tekening()).boven[100]).toBe(20);
});

test('verdeelt onbekende treinen gelijk', () => {
  expect(bakgrenzen('onbekend', 4)).toEqual([0.25, 0.5, 0.75]);
  expect(bakgrenzen('slt_4', 4)).toHaveLength(3);
});
