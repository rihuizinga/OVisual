import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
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

test('de stad staat er meteen in, en je kunt erheen zodra de weg er ligt, zonder de lijst te sluiten', () => {
  vi.useFakeTimers();
  // jsdom kent geen vensters.
  HTMLDialogElement.prototype.showModal = function toon() { this.open = true; };
  HTMLDialogElement.prototype.close = function sluit() { this.open = false; };
  const onKies = vi.fn();
  let klaar = false;
  let treinen = 1;
  const markt = () => ({ id: 'markt', naam: 'Markt', plekken: [], wacht: !klaar });
  const groepen = () => [
    { kop: 'Treinen', bestemmingen: [{ id: 'trein', naam: `Trein ${treinen}`, plekken: [] }] },
    { kop: 'In de stad', bestemmingen: [markt()], ...(!klaar && { uitleg: 'Nog niet.' }) },
  ];
  render(<GaNaar groepen={groepen} metLift={false} onKies={onKies} doel={null} toonDoel onStop={vi.fn()} onVliegen={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Loop naar' }));
  const knop = screen.getByRole('button', { name: 'Markt', description: 'Nog niet.' });
  expect(knop.getAttribute('aria-disabled')).toBe('true');
  knop.focus();
  fireEvent.click(knop);
  expect(onKies).not.toHaveBeenCalled();
  [klaar, treinen] = [true, 2];
  act(() => void vi.advanceTimersByTime(600));
  // Dezelfde knop, met het toetsenbord er nog op; en de treinen versprongen niet onder je vinger.
  expect(document.activeElement).toBe(knop);
  expect(screen.queryByText('Nog niet.')).toBeNull();
  expect(screen.getByRole('button', { name: 'Trein 1' })).toBeTruthy();
  expect(screen.getByRole('status').textContent).toBe('De weg erheen ligt er nu.');
  fireEvent.click(knop);
  expect(onKies).toHaveBeenCalledOnce();
  vi.useRealTimers();
});

test('onderaan de lijst ga je naar een heel andere plaats', () => {
  const onVliegen = vi.fn();
  render(<GaNaar groepen={() => []} metLift={false} onKies={vi.fn()} doel={null} toonDoel onStop={vi.fn()} onVliegen={onVliegen} />);
  fireEvent.click(screen.getByText('Vlieg naar een andere plaats'));
  expect(onVliegen).toHaveBeenCalledOnce();
});
