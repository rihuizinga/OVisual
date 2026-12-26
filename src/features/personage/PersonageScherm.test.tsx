import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { leesPersonage } from '@/lib/3d/personage/opslag';
import { ONDERDELEN } from './onderdelen';
import { PersonageScherm } from './PersonageScherm';

const beeld = vi.hoisted(() => ({ kleed: vi.fn(), kijkNaar: vi.fn(), draai: vi.fn(), opruimen: vi.fn() }));
vi.mock('./voorbeeld3d', () => ({ maakVoorbeeld: () => beeld }));

beforeEach(() => {
  localStorage.clear();
  // jsdom kent het venster nog niet; in de browser is het echt.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function open(onKlaar = () => {}) {
  render(<main><PersonageScherm onKlaar={onKlaar} /></main>);
}
const radio = (name: string) => screen.getByRole('radio', { name });
const knop = (name: string) => screen.getByRole('button', { name });

test('elk onderdeel volgt de WCAG-regels', async () => {
  open();
  for (const { naam } of ONDERDELEN) {
    fireEvent.click(radio(naam));
    const uitslag = await axe.run(document.body, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(uitslag.violations.map(({ id, nodes }) => `${id}: ${nodes[0]!.html}`)).toEqual([]);
  }
}, 30_000);

test('een keuze is meteen te zien en bewaard', () => {
  open();
  fireEvent.click(radio('Haar'));
  fireEvent.click(radio('Krullen'));
  expect(leesPersonage().haar.soort).toBe('krullen');
  expect(beeld.kleed.mock.lastCall![0].haar.soort).toBe('krullen');
  expect(beeld.kijkNaar).toHaveBeenLastCalledWith(true);
});

test('na "Verras me" kun je terug naar je vorige personage', () => {
  open();
  const eerst = leesPersonage();
  expect(screen.queryByRole('button', { name: 'Vorige' })).toBeNull();
  fireEvent.click(knop('Verras me'));
  expect(leesPersonage()).not.toEqual(eerst);
  fireEvent.click(knop('Vorige'));
  expect(leesPersonage()).toEqual(eerst);
});

test('draaien kan zonder slepen; Klaar en Escape sluiten het scherm', () => {
  const klaar = vi.fn();
  open(klaar);
  fireEvent.click(knop('Draai naar links'));
  expect(beeld.draai).toHaveBeenCalledOnce();
  fireEvent.click(knop('Klaar'));
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  expect(klaar).toHaveBeenCalledTimes(2);
});
