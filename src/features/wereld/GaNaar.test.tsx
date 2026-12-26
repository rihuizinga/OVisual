import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { GaNaar } from './GaNaar';

afterEach(cleanup);

test('onderweg zie je waarheen, en met dezelfde knop stop je; het toetsenbord blijft op zijn plek', () => {
  const onStop = vi.fn();
  const toon = (doel: string | null) => (
    <GaNaar groepen={() => []} metLift={false} onKies={vi.fn()} doel={doel} toonDoel onStop={onStop} onVliegen={vi.fn()} />
  );
  const { rerender } = render(toon(null));
  const knop = screen.getByRole('button', { name: 'Loop naar' });
  knop.focus();
  rerender(toon('Spoor 1'));
  expect(screen.getByText('Onderweg naar Spoor 1')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Stop met lopen' }));
  expect(onStop).toHaveBeenCalledOnce();
  rerender(toon(null));
  expect(screen.queryByText('Onderweg naar Spoor 1')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Loop naar' }));
});

test('onderaan de lijst ga je naar een heel andere plaats', () => {
  const onVliegen = vi.fn();
  render(<GaNaar groepen={() => []} metLift={false} onKies={vi.fn()} doel={null} toonDoel onStop={vi.fn()} onVliegen={onVliegen} />);
  fireEvent.click(screen.getByText('Vlieg naar een andere plaats'));
  expect(onVliegen).toHaveBeenCalledOnce();
});
