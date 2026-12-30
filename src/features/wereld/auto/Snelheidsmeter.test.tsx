import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Snelheidsmeter } from './Snelheidsmeter';

it('toont de snelheid, en een tik zet harder rijden aan of uit', () => {
  const onHard = vi.fn();
  const { rerender } = render(<Snelheidsmeter stand={{ kmu: 28, tot: 60, hard: false, achteruit: false }} onHard={onHard} />);
  const knop = screen.getByRole('button', { name: 'Harder rijden' });
  expect(knop.textContent).toContain('28');
  expect(knop.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(knop);
  expect(onHard).toHaveBeenLastCalledWith(true);
  rerender(<Snelheidsmeter stand={{ kmu: 12, tot: 120, hard: true, achteruit: true }} onHard={onHard} />);
  expect(knop.textContent).toContain('R 12');
  fireEvent.click(knop);
  expect(onHard).toHaveBeenLastCalledWith(false);
});
