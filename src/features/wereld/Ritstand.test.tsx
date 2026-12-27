import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { treinsoort, Volgendehalte } from './Ritstand';

afterEach(cleanup);

test('onderweg lees je welke trein het is en waar hij hierna stopt', () => {
  expect(treinsoort('Intercity naar Amsterdam Centraal')).toBe('Intercity');
  expect(treinsoort('Sprinter')).toBe('Sprinter');
  render(<Volgendehalte rit={{ trein: 'Intercity naar Amsterdam Centraal', volgende: 'Den Haag HS' }} />);
  expect(screen.getByText('Volgende: Den Haag HS')).toBeTruthy();
});

test('op een station, of als de volgende halte niet bekend is, staat er niets', () => {
  const { container, rerender } = render(<Volgendehalte rit={null} />);
  rerender(<Volgendehalte rit={{ trein: 'Sprinter naar Dordrecht', volgende: null }} />);
  expect(container.textContent).toBe('');
});
