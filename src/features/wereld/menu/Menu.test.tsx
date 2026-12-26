import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Menu } from './Menu';

afterEach(cleanup);

const knop = () => screen.getByRole('button', { name: 'Menu' });
const inhoud = () => screen.queryByRole('button', { name: 'Geluid' });
const toon = () => render(<><canvas data-testid="beeld" /><Menu><button type="button">Geluid</button></Menu></>);

test('het menu is dicht tot je het opent, en een keuze erin laat het open', () => {
  toon();
  expect(inhoud()).toBeNull();
  fireEvent.click(knop());
  expect(knop().getAttribute('aria-expanded')).toBe('true');
  fireEvent.pointerDown(inhoud()!);
  fireEvent.click(inhoud()!);
  expect(inhoud()).not.toBeNull();
});

test('wie verder loopt of rondkijkt, sluit het menu vanzelf', () => {
  toon();
  fireEvent.click(knop());
  fireEvent.pointerDown(screen.getByTestId('beeld'));
  expect(inhoud()).toBeNull();
});

test('Escape sluit het menu en zet het toetsenbord terug op de knop', () => {
  toon();
  fireEvent.click(knop());
  inhoud()!.focus();
  fireEvent.keyDown(inhoud()!, { key: 'Escape' });
  expect(inhoud()).toBeNull();
  expect(document.activeElement).toBe(knop());
});
