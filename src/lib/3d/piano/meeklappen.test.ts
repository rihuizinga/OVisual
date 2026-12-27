import { expect, test } from 'vitest';
import type { Slot } from '../publiek/typen';
import { maakKlapbeurt } from './meeklappen';

const STAP_S = 0.05;

function maakProef() {
  const ik = { x: 1, y: 0, z: 2, hoek: 0 };
  let [slot, gast]: [Slot | null, boolean] = [null, true];
  const klappen: number[] = [];
  const beurt = maakKlapbeurt({ optreden: { slot: () => slot }, ik: () => ik, gast: () => gast, klank: (hand) => void klappen.push(hand) });
  return {
    ik, klappen, beurt,
    knop: () => beurt.handelingen()[0],
    klaar: () => void ([slot, gast] = [{ nr: 1, hoe: 'vol' }, false]),
    laat(sec: number) {
      let geklapt = false;
      for (let t = 0; t < sec; t += STAP_S) geklapt = beurt.ververs(STAP_S).gebaar === 'klappen' || geklapt;
      return geklapt;
    },
  };
}

test('je kunt meeklappen zolang een ander speelt en vlak daarna, met je eigen handen', () => {
  const proef = maakProef();
  proef.laat(1);
  expect(proef.knop()?.naam).toBe('Klap mee');
  proef.klaar();
  proef.laat(2);
  proef.knop()!.doe();
  expect(proef.knop()).toBeUndefined();
  expect(proef.laat(8)).toBe(true);
  expect(proef.klappen.length).toBeGreaterThan(5);
  expect(new Set(proef.klappen).size).toBe(1);
  expect(proef.knop()).toBeUndefined();
});

test('loop je weg, dan houd je op met klappen', () => {
  const proef = maakProef();
  proef.laat(1);
  proef.knop()!.doe();
  proef.laat(2.5);
  const tot = proef.klappen.length;
  proef.ik.x += 1;
  proef.laat(4);
  expect(proef.klappen).toHaveLength(tot);
});
