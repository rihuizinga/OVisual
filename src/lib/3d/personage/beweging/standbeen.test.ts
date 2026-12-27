import { expect, test } from 'vitest';
import { BOVENBEEN, HEUP, ONDERBEEN } from '../vorm/skelet';
import { zetGang } from './gang';
import { staandeel } from './lopen/tempo';
import { POSE, POSE_MAAT, VOET } from './pose';

/** Knie van het standbeen in graden, van neerkomen tot afzetten; 0 is recht. */
function standbeen(snelheid: number): number[] {
  const p = new Float32Array(POSE_MAAT);
  return Array.from({ length: 21 }, (_, k) => {
    zetGang(p, (k / 20) * staandeel(snelheid) * 0.999, snelheid, 0);
    const [x, y, z] = [VOET.x, VOET.y, VOET.z].map((as) => p[POSE.voetL + as]!) as [number, number, number];
    const ver = Math.hypot(x - p[POSE.bekkenX]!, HEUP[1] + p[POSE.bekkenY]! - y, z - p[POSE.bekkenZ]!);
    const c = (BOVENBEEN ** 2 + ONDERBEEN ** 2 - ver * ver) / (2 * BOVENBEEN * ONDERBEEN);
    return 180 - (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
  });
}

test.each([3, 4, 5, 6, 7])('wie met %s m/s rent, veert licht in zijn knie en strekt het been bij het afzetten', (snelheid) => {
  const knie = standbeen(snelheid);
  expect(Math.max(...knie)).toBeLessThan(43);
  expect([...knie].sort((a, b) => a - b)[10]).toBeLessThan(38);
  expect(knie[20]).toBeGreaterThan(20);
  expect(knie[20]).toBeLessThan(32);
});
