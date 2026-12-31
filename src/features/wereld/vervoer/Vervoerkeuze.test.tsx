import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { Vervoerkeuze } from './Vervoerkeuze';

test('je ziet waar je mee bent, en kiest met twee tikken iets anders', () => {
  const wereld = { vervoer: () => 'lopen' as const, kiesVervoer: vi.fn() };
  render(<Vervoerkeuze wereld={wereld} houder={document.body} />);
  expect(screen.queryByRole('group')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Vervoer: Lopen. Wissel' }));
  expect(screen.queryByRole('button', { name: 'Lopen' })).toBeNull();
  for (const naam of ['Fiets', 'Auto']) expect(screen.getByRole('button', { name: naam })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Bezem' }));
  expect(wereld.kiesVervoer).toHaveBeenCalledWith('bezem');
  expect(screen.queryByRole('group')).toBeNull();
});
