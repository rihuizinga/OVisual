import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { maakInstellingen } from '@/lib/3d/geluid/instellingen';
import { Geluidknop } from './Geluidknop';

afterEach(cleanup);

test('zet het geluid uit, en dat blijft zo als je later terugkomt', () => {
  localStorage.clear();
  const { unmount } = render(<Geluidknop geluid={maakInstellingen()} />);
  const knop = () => screen.getByRole('button', { name: 'Geluid' });
  expect(knop().getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(knop());
  expect(knop().getAttribute('aria-pressed')).toBe('false');
  unmount();
  render(<Geluidknop geluid={maakInstellingen()} />);
  expect(knop().getAttribute('aria-pressed')).toBe('false');
});
