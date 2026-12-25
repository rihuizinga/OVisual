import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { ZoekScherm } from './ZoekScherm';

afterEach(cleanup);

async function kies(label: string, tekst: string, naam: string) {
  fireEvent.change(screen.getByRole('combobox', { name: label }), { target: { value: tekst } });
  fireEvent.click(await screen.findByRole('option', { name: new RegExp(naam) }));
}

const waarde = (label: string) => screen.getByRole<HTMLInputElement>('combobox', { name: label }).value;

test('geeft een complete zoekvraag door', async () => {
  const onZoek = vi.fn();
  render(<ZoekScherm onZoek={onZoek} />);
  await kies('Van', 'delft', 'Delft');
  await kies('Naar', 'breda', 'Breda');
  fireEvent.click(screen.getByRole('radio', { name: 'Aankomst' }));
  fireEvent.change(screen.getByLabelText('Datum'), { target: { value: '2027-01-02' } });
  fireEvent.change(screen.getByLabelText('Tijd'), { target: { value: '09:30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Zoek reis' }));

  expect(onZoek).toHaveBeenCalledExactlyOnceWith({
    van: expect.objectContaining({ id: 'dt' }),
    naar: expect.objectContaining({ id: 'bd' }),
    datum: '2027-01-02',
    tijd: '09:30',
    moment: 'aankomst',
  });
});

test('kiest een halte met het toetsenbord', async () => {
  render(<ZoekScherm onZoek={vi.fn()} />);
  const van = screen.getByRole('combobox', { name: 'Van' });
  fireEvent.change(van, { target: { value: 'utrecht' } });
  await screen.findAllByRole('option');
  fireEvent.keyDown(van, { key: 'ArrowDown' });
  fireEvent.keyDown(van, { key: 'Enter' });
  expect(waarde('Van')).toBe('Utrecht Overvecht');
});

test('wisselt van en naar', async () => {
  render(<ZoekScherm onZoek={vi.fn()} />);
  await kies('Van', 'delft', 'Delft');
  fireEvent.click(screen.getByRole('button', { name: 'Van en naar omwisselen' }));
  expect([waarde('Van'), waarde('Naar')]).toEqual(['', 'Delft']);
});

test('zoekt niet met een leeg formulier', () => {
  const onZoek = vi.fn();
  render(<ZoekScherm onZoek={onZoek} />);
  fireEvent.click(screen.getByRole('button', { name: 'Zoek reis' }));
  expect(screen.getByText('Vul in waar je vertrekt.')).toBeTruthy();
  expect(onZoek).not.toHaveBeenCalled();
});
