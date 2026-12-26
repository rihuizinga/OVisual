import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import { Reislijst } from './Reislijst';

afterEach(cleanup);

const nu = Date.parse('2026-12-26T09:00:00Z');
const rijdt = maakReis([maakEtappe(maakStop('Delft', '10:30'), maakStop('Utrecht', '11:30'))], { id: 'rijdt' });
const vervalt = maakReis([maakEtappe(maakStop('Delft', '10:00'), maakStop('Utrecht', '11:00'))], {
  id: 'vervalt', haalbaar: false, melding: 'Deze reis vervalt', oorzaak: 'Door een stroomstoring rijden er minder treinen.',
});
const toon = (reizen: (typeof rijdt)[]) => render(<Reislijst reizen={reizen} datum="2026-12-26" nu={nu} onKies={vi.fn()} />);

test('toont eerst wat rijdt, met de reden bovenaan en de rest dichtgeklapt', () => {
  const { container } = toon([vervalt, rijdt]);
  const kaarten = screen.getAllByRole('button', { hidden: true }).map(({ textContent }) => textContent);
  expect(kaarten[0]).toContain('11:30');
  expect(container.querySelector('details')!.open).toBe(false);
  expect(screen.getByText('1 reis gaat niet door')).toBeTruthy();
  expect(screen.getAllByText(vervalt.oorzaak!)).toHaveLength(1);
});

test('zegt het duidelijk als er niets rijdt', () => {
  const { container } = toon([vervalt]);
  expect(screen.getByRole('alert').textContent).toContain('Rond deze tijd kun je deze reis niet maken.');
  expect(container.querySelector('details')!.open).toBe(true);
});
