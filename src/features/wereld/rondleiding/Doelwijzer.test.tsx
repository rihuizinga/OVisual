import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Wegstand } from '@/lib/3d/wereld/wegwijs/maakWegwijs';
import { Doelwijzer } from './Doelwijzer';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test('je leest wat je moet doen en hoe ver het nog is, en stoppen kan altijd', () => {
  let stand: Wegstand | null = null;
  const wijsWeg = vi.fn(() => void (stand = null));
  const houder = document.body.appendChild(document.createElement('div'));
  const tik = () => act(() => void vi.advanceTimersByTime(200));
  render(<Doelwijzer wereld={{ onderweg: () => stand, wijsWeg }} houder={houder} />);
  expect(screen.queryByRole('region')).toBeNull();
  stand = { naar: 'Gamma', meters: null, aanwijzing: null };
  tik();
  expect(screen.getByRole('region', { name: 'De weg' }).textContent).toContain('Even de weg zoeken');
  stand = { naar: 'Gamma', meters: 1240, aanwijzing: { soort: 'links', tekst: 'Ga hier linksaf' } };
  tik();
  expect(screen.getByRole('region').textContent).toContain('Gamma, nog 1,2 km');
  expect(screen.getByRole('status').textContent).toBe('Op weg naar Gamma. Ga hier linksaf.');
  fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
  tik();
  expect(wijsWeg).toHaveBeenCalledWith(null);
  expect(screen.queryByRole('region')).toBeNull();
});
