import { act, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Omroep } from './Omroep';

type Lees = (regel: { plek: 'station'; tekst: string } | null) => void;

test('de omroep staat in beeld zolang hij klinkt', () => {
  const lezers = new Set<Lees>();
  const wereld = {
    bijOmroep(lees: Lees) {
      lezers.add(lees);
      return () => void lezers.delete(lees);
    },
  };
  const { unmount } = render(<Omroep wereld={wereld} onderBericht={false} />);
  const meld = (tekst: string | null) => act(() => lezers.forEach((lees) => lees(tekst === null ? null : { plek: 'station', tekst })));
  expect(screen.getByRole('status').textContent).toBe('');
  meld('De Sprinter naar Dordrecht vertrekt zo van spoor 4.');
  expect(screen.getByRole('status').textContent).toBe('Omroep De Sprinter naar Dordrecht vertrekt zo van spoor 4.');
  meld(null);
  expect(screen.getByRole('status').textContent).toBe('');
  unmount();
  expect(lezers.size).toBe(0);
});
