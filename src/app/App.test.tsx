import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { App } from './App';

test('toont de naam van de app', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'OV-planner' })).toBeTruthy();
});
