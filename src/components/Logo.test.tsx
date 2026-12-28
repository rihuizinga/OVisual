import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Logo } from './Logo';

/** De testomgeving kent geen animaties; React luistert daar naar de oude naam. */
const eindigt = (el: Element) => fireEvent(el, new Event('webkitAnimationEnd', { bubbles: true }));

it('speelt één keer en staat daarna stil', () => {
  const { container } = render(<Logo />);
  expect(screen.getByText('OVisual')).toBeTruthy();
  const logo = container.firstElementChild!;
  const knippert = container.querySelector('g')!;
  const bijStart = logo.className;

  // Het oog is dan open, maar de trein moet nog komen.
  eindigt(container.querySelector('path')!);
  expect(logo.className).toBe(bijStart);

  eindigt(knippert);
  expect(logo.className).not.toBe(bijStart);
});
