import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Logo } from './Logo';
import { LOGO_DUUR, logoBeeld, penstand } from './logoBeeld';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const zetBeweging = (weinig: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: weinig }));

it('eindigt precies als het stilstaande logo', () => {
  const { ooglijn, letters, trein, lampen, spoor, bielzen, punt, puntVers } = logoBeeld(LOGO_DUUR);
  for (const { tot, vers } of [ooglijn, ...letters]) expect([tot, ...vers].every((p) => p === 1)).toBe(true);
  expect(trein.maat).toBe(1);
  expect(Math.abs(trein.duik)).toBeLessThan(0.01);
  expect(lampen).toBeCloseTo(0);
  expect([spoor.boven, spoor.onder]).toEqual([46.5, 59]);
  expect(bielzen.filter(({ zicht }) => zicht > 0.01).map(({ y }) => y.toFixed(1)).sort()).toEqual(['49.5', '55.5']);
  expect([punt, puntVers]).toEqual([1, 0]);
});

it('laat de trein alleen dichterbij komen en schrijft de letters na elkaar', () => {
  let vorige = logoBeeld(0);
  for (let t = 0; t <= LOGO_DUUR; t += 1 / 60) {
    const nu = logoBeeld(t);
    expect(nu.trein.maat).toBeGreaterThanOrEqual(vorige.trein.maat);
    expect(nu.letters.filter(({ tot }) => tot > 0 && tot < 1).length).toBeLessThanOrEqual(1);
    nu.letters.forEach(({ tot }, i) => expect(tot).toBeGreaterThanOrEqual(vorige.letters[i]!.tot));
    vorige = nu;
  }
});

it('remt de pen in een hoek', () => {
  const stap = (p: number) => penstand(p + 0.01, [0.5]) - penstand(p, [0.5]);
  expect(stap(0.49)).toBeLessThan(stap(0.25) / 2);
  expect(penstand(1, [0.5])).toBe(1);
});

it('speelt één keer, van leeg naar het hele logo', () => {
  zetBeweging(false);
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  const { container } = render(<Logo />);
  const lijnen = () => container.querySelectorAll('svg > path, svg > g path').length;
  expect(screen.getByText('OVisual')).toBeTruthy();
  const leeg = lijnen();
  act(() => { vi.advanceTimersByTime(LOGO_DUUR * 1000 + 200); });
  expect(lijnen()).toBeGreaterThan(leeg + 8);
  expect(container.querySelector('[stroke-dasharray]')).toBeNull();
});

it('staat meteen stil voor wie om minder beweging vraagt', () => {
  zetBeweging(true);
  const { container } = render(<Logo />);
  expect(container.querySelector('[stroke-dasharray]')).toBeNull();
  expect(container.querySelectorAll('svg > g path').length).toBeGreaterThan(8);
});
