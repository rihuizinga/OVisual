import { expect, test, vi } from 'vitest';
import { maakBeurt, VRAGEN } from './beurt';

const wacht = (beurt: ReturnType<typeof maakBeurt>, sec: number) => { for (let t = 0; t < sec; t += 0.1) beurt.ververs(0.1); };

test('je trekt een nummer, wacht op twee anderen en wordt dan opgeroepen', () => {
  const roep = vi.fn();
  const beurt = maakBeurt(roep);
  beurt.begin();
  beurt.kies('paspoort');
  expect([beurt.stand(), beurt.nummer(), beurt.balie()]).toEqual(['wacht', 'A 15', null]);
  wacht(beurt, 15);
  expect(roep.mock.calls).toEqual([[false], [false]]);
  expect(beurt.stand()).toBe('wacht');
  wacht(beurt, 8);
  expect(roep).toHaveBeenLastCalledWith(true);
  expect(beurt.stand()).toBe('opgeroepen');
  expect(beurt.rij()[0]).toEqual({ nummer: 'A 15', balie: beurt.balie() });
  beurt.vertel();
  expect(beurt.antwoord()).toBe(VRAGEN.paspoort.antwoord);
  wacht(beurt, 10);
  expect([beurt.stand(), beurt.nummer(), beurt.balie()]).toEqual(['rust', null, null]);
});

test('op het scherm staan altijd vier verschillende nummers en balies, ook na heel veel beurten', () => {
  const beurt = maakBeurt(() => {});
  for (let keer = 0; keer < 200; keer++) {
    beurt.kies(keer % 2 ? 'paspoort' : 'verhuizen');
    wacht(beurt, 23);
    expect(beurt.stand()).toBe('opgeroepen');
    const rij = beurt.rij();
    expect(new Set(rij.map(({ nummer }) => nummer)).size).toBe(4);
    expect(new Set(rij.map(({ balie }) => balie)).size).toBe(4);
    for (const { nummer, balie } of rij) {
      expect(nummer).toMatch(/^[A-D] \d\d$/);
      expect(balie).toBeGreaterThanOrEqual(1);
      expect(balie).toBeLessThanOrEqual(12);
    }
    beurt.stop();
  }
});

test('zonder nummer gebeurt er niets, en wie wegloopt wordt vergeten', () => {
  const roep = vi.fn();
  const beurt = maakBeurt(roep);
  wacht(beurt, 60);
  expect(roep).not.toHaveBeenCalled();
  beurt.begin();
  wacht(beurt, 41);
  expect(beurt.stand()).toBe('rust');
});

test('is er geen personeel meer, dan vervalt je nummer; je antwoord krijg je nog', () => {
  let open = true;
  const roep = vi.fn();
  const beurt = maakBeurt(roep, () => open);
  beurt.kies('paspoort');
  open = false;
  wacht(beurt, 1);
  expect([beurt.stand(), beurt.nummer()]).toEqual(['rust', null]);
  wacht(beurt, 30);
  expect(roep).not.toHaveBeenCalled();
  open = true;
  beurt.kies('verhuizen');
  wacht(beurt, 23);
  beurt.vertel();
  open = false;
  wacht(beurt, 1);
  expect(beurt.stand()).toBe('antwoord');
});
