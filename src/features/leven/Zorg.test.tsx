import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Zorg } from './Zorg';

afterEach(cleanup);

test('in de zorg eerst luisteren en daarna pas de dienst afronden', () => {
  const klaar = vi.fn();
  render(<Zorg niveau={0} klaar={klaar} />);
  fireEvent.click(screen.getByText(/Een stoel aanwijzen/));
  expect(klaar).not.toHaveBeenCalled();
  expect(screen.queryByText('Dienst afronden')).toBeNull();
  fireEvent.click(screen.getByText(/Vragen of ze samen/));
  fireEvent.click(screen.getByText('Dienst afronden'));
  expect(klaar).toHaveBeenCalledTimes(1);
});
