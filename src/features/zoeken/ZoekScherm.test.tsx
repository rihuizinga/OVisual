import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { Halte } from '@/services/ov/types';
import { ZoekScherm } from './ZoekScherm';

vi.mock('@/services/ov/ovService', () => {
  const halte = (id: string, naam: string): Halte => ({ id, naam, toelichting: null, soorten: ['trein'] });
  const haltes = [
    halte('dt', 'Delft'), halte('bd', 'Breda'), halte('rtb', 'Rotterdam Blaak'),
    halte('ut', 'Utrecht Centraal'), halte('uto', 'Utrecht Overvecht'),
  ];
  return {
    ovService: {
      zoekHaltes: async (tekst: string) => haltes.filter(({ naam }) => naam.toLowerCase().includes(tekst)),
    },
  };
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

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
  fireEvent.click(screen.getByRole('button', { name: 'Nu vertrekken' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Aankomst' }));
  fireEvent.change(screen.getByLabelText('Datum'), { target: { value: '2027-01-02' } });
  fireEvent.change(screen.getByLabelText('Tijd'), { target: { value: '09:30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Zoek reis' }));

  expect(onZoek).toHaveBeenCalledExactlyOnceWith({
    van: expect.objectContaining({ id: 'dt' }),
    via: null,
    naar: expect.objectContaining({ id: 'bd' }),
    datum: '2027-01-02',
    tijd: '09:30',
    moment: 'aankomst',
    opties: { vervoer: ['trein', 'metro', 'tram', 'bus'], zonderTrappen: false, extraOverstaptijd: false },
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

test('geeft tussenstop en reisopties door', async () => {
  const onZoek = vi.fn();
  render(<ZoekScherm onZoek={onZoek} />);
  await kies('Van', 'delft', 'Delft');
  await kies('Naar', 'breda', 'Breda');
  fireEvent.click(screen.getByRole('button', { name: '+ Via' }));
  await kies('Via', 'blaak', 'Rotterdam Blaak');
  fireEvent.click(screen.getByRole('button', { name: 'Reisopties' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Bus' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Zonder trappen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Reisopties' }));
  expect(screen.getByRole('button', { name: 'Reisopties: zonder bus, zonder trappen' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Zoek reis' }));

  expect(onZoek).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      via: expect.objectContaining({ id: 'rtb' }),
      opties: { vervoer: ['trein', 'metro', 'tram'], zonderTrappen: true, extraOverstaptijd: false },
    }),
  );
});

test('haalt de tussenstop weer weg', () => {
  render(<ZoekScherm onZoek={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: '+ Via' }));
  fireEvent.click(screen.getByRole('button', { name: 'Via verwijderen' }));
  expect(screen.queryByRole('combobox', { name: 'Via' })).toBeNull();
});

test('verbergt de reisopties tot je ze opent', () => {
  render(<ZoekScherm onZoek={vi.fn()} />);
  expect(screen.queryByRole('checkbox', { name: 'Bus' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Reisopties' }));
  expect(screen.getByRole('checkbox', { name: 'Bus' })).toBeTruthy();
});

test('zoekt een eerdere reis met één tik opnieuw', async () => {
  const onZoek = vi.fn();
  const eerste = render(<ZoekScherm onZoek={onZoek} />);
  await kies('Van', 'delft', 'Delft');
  await kies('Naar', 'breda', 'Breda');
  fireEvent.click(screen.getByRole('button', { name: 'Zoek reis' }));
  eerste.unmount();

  render(<ZoekScherm onZoek={onZoek} />);
  fireEvent.click(screen.getByRole('button', { name: 'Breda vanaf Delft' }));
  expect(onZoek).toHaveBeenCalledTimes(2);
  expect(onZoek).toHaveBeenLastCalledWith(expect.objectContaining({ van: expect.objectContaining({ id: 'dt' }), moment: 'vertrek' }));
});

test('onthoudt dat iemand geen trappen kan nemen', async () => {
  const eerste = render(<ZoekScherm onZoek={vi.fn()} />);
  await kies('Van', 'delft', 'Delft');
  await kies('Naar', 'breda', 'Breda');
  fireEvent.click(screen.getByRole('button', { name: 'Reisopties' }));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Zonder trappen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Zoek reis' }));
  eerste.unmount();

  render(<ZoekScherm onZoek={vi.fn()} />);
  expect(screen.getByRole('button', { name: /^Reisopties: .*trappen/i })).toBeTruthy();
});
