import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { Vangnet } from './Vangnet';

function Stuk(): never {
  throw new Error('kapot');
}

test('toont een melding in plaats van een lege pagina', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<Vangnet><Stuk /></Vangnet>);
  expect(screen.getByText('Er ging iets mis in de app.')).toBeTruthy();
});
