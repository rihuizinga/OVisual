import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { bovensteRegel } from './meelezen';
import { Omroep } from './Omroep';

type Lees = (regel: { plek: 'station'; tekst: string } | null) => void;

afterEach(cleanup);

test('de omroep staat in beeld zolang hij klinkt', () => {
  const lezers = new Set<Lees>();
  const wereld = {
    bijOmroep(lees: Lees) {
      lezers.add(lees);
      return () => void lezers.delete(lees);
    },
  };
  const { unmount } = render(<Omroep wereld={wereld} />);
  const meld = (tekst: string | null) => act(() => lezers.forEach((lees) => lees(tekst === null ? null : { plek: 'station', tekst })));
  expect(screen.getByRole('status').textContent).toBe('');
  meld('De Sprinter naar Dordrecht vertrekt zo van spoor 4.');
  expect(screen.getByRole('status').textContent).toBe('Omroep De Sprinter naar Dordrecht vertrekt zo van spoor 4.');
  meld(null);
  expect(screen.getByRole('status').textContent).toBe('');
  unmount();
  expect(lezers.size).toBe(0);
});

test('kijkt iemand je aan, dan is de omroep één regel tot je hem openklapt', () => {
  let lees: Lees = () => {};
  const wereld = { bijOmroep: (nieuw: Lees) => {
    lees = nieuw;
    return () => undefined;
  } };
  const { rerender } = render(<Omroep wereld={wereld} klein />);
  act(() => lees({ plek: 'station', tekst: 'Goedemorgen en welkom in de Intercity.' }));
  // Wie niet ziet, hoort de tekst gewoon.
  const status = screen.getByRole('status');
  expect(status.className).toBe('alleen-voorlezen');
  expect(status.textContent).toContain('welkom in de Intercity');
  const knop = screen.getByRole('button', { name: 'Omroep: tik om te lezen' });
  fireEvent.click(knop);
  expect(status.className).not.toBe('alleen-voorlezen');
  expect(knop.getAttribute('aria-expanded')).toBe('true');
  rerender(<Omroep wereld={wereld} />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByRole('status').className).not.toBe('alleen-voorlezen');
});

test('een lange omroep begint bovenaan, schuift met de stem mee en eindigt bij de laatste drie regels', () => {
  const op = (sec: number) => bovensteRegel(sec, 200, 6);
  expect([0, 2, 5].map(op)).toEqual([0, 0, 0]);
  expect(op(8.5)).toBe(2);
  expect([15, 60].map(op)).toEqual([3, 3]);
  expect(bovensteRegel(30, 60, 2)).toBe(0);
});
