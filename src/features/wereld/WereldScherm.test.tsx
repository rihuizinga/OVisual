import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { WereldScherm } from './WereldScherm';

vi.mock('./WereldBeeld', () => ({ WereldBeeld: () => null }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('achter het vraagteken lees je dat de prijzen in de winkels bedacht zijn', () => {
  vi.stubGlobal('fetch', () => new Promise(() => undefined));
  const invoer = { onTelefoon: vi.fn(), opTelefoon: false, onVliegen: vi.fn(), personage: () => null, briefje: { plek: null } };
  render(<WereldScherm station={{ id: 'DT', naam: 'Delft' }} {...invoer} />);
  const regel = screen.getByText(/In de winkels koop je met speelgeld/);
  expect(regel.textContent).toContain('De prijzen zijn bedacht, ook bij winkels met een echte naam.');
  expect(regel.closest('dialog')).not.toBeNull();
});
