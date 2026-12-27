import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { Aanbod } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { Gebruiken } from './dingen/Gebruiken';
import { OPSTAAN } from '@/lib/3d/wereld/gebruik/zitten';
import { Rondom } from './Rondom';
import { Tas } from './Tas';

// jsdom kent geen vensters.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function open() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function sluit() {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});
afterEach(cleanup);

const automaat = (reden: string | null, ...namen: string[]): Aanbod =>
  ({ id: 'a', naam: 'Kaartautomaat', reden, handelingen: namen.map((naam) => ({ id: naam, naam })) });
const maakGebruik = () => ({ doe: vi.fn(), kies: vi.fn(), rondom: () => [{ id: 'bak', naam: 'Prullenbak' }] });

test('het toetsenbord blijft bij het ding, ook als er even niets te kiezen is', () => {
  const gebruik = maakGebruik();
  const toon = (ding: Aanbod | null) => <Gebruiken gebruik={gebruik} ding={ding} />;
  const { rerender } = render(toon(automaat(null, 'Betalen')));
  const knop = screen.getByRole('button', { name: 'Betalen' });
  knop.focus();
  fireEvent.click(knop);
  expect(gebruik.doe).toHaveBeenCalledWith('Betalen');
  rerender(toon(automaat('Je kaartje wordt gemaakt')));
  expect(screen.getByRole('status').textContent).toBe('Je kaartje wordt gemaakt');
  expect(screen.getByRole('group', { name: 'Kaartautomaat' }).contains(document.activeElement)).toBe(true);
});

test('bij het ding staan alleen de handelingen zelf', () => {
  render(<Gebruiken gebruik={maakGebruik()} ding={automaat(null, 'Betalen')} />);
  expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Betalen']);
});

test('zonder precies te tikken kies je een ding uit de lijst in het menu', () => {
  const gebruik = maakGebruik();
  render(<Rondom gebruik={gebruik} />);
  fireEvent.click(screen.getByRole('button', { name: 'Dingen om je heen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Prullenbak' }));
  expect(gebruik.kies).toHaveBeenCalledWith('bak');
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('de tas is er alleen als er iets in zit', () => {
  const onNeem = vi.fn();
  const toon = (inhoud: { id: string; naam: string }[]) => <Tas inhoud={inhoud} onNeem={onNeem} />;
  const { rerender } = render(toon([]));
  expect(screen.queryByRole('button')).toBeNull();
  rerender(toon([{ id: 'hap-1', naam: 'Hap appel' }]));
  fireEvent.click(screen.getByRole('button', { name: 'Eten uit je tas' }));
  fireEvent.click(screen.getByRole('button', { name: 'Hap appel' }));
  expect(onNeem).toHaveBeenCalledWith('hap-1');
});

test('zittend staan er hooguit twee knoppen in beeld, en de rest achter Meer', () => {
  const gebruik = maakGebruik();
  const namen = () => screen.getAllByRole('button').map(({ textContent }) => textContent);
  const zit = { ...automaat(null, 'Sta op', 'Leeslampje aan', 'Telefoon opladen', 'Tafeltje uitklappen'), id: OPSTAAN };
  render(<Gebruiken gebruik={gebruik} ding={zit} />);
  expect(namen()).toEqual(['Sta op', 'Leeslampje aan', 'Meer']);
  fireEvent.click(screen.getByRole('button', { name: 'Meer' }));
  expect(namen()).toEqual(['Telefoon opladen', 'Tafeltje uitklappen', 'Terug']);
  fireEvent.click(screen.getByRole('button', { name: 'Telefoon opladen' }));
  expect(gebruik.doe).toHaveBeenCalledWith('Telefoon opladen');
  fireEvent.click(screen.getByRole('button', { name: 'Terug' }));
  expect(namen()).toEqual(['Sta op', 'Leeslampje aan', 'Meer']);
});

test('bij een ding met veel handelingen valt er nooit een knop buiten beeld: je bladert met Meer', () => {
  const metKnoppen = (aantal: number, id = 'ding') =>
    ({ ...automaat(null, ...Array.from({ length: aantal }, (_, i) => `Knop ${i + 1}`)), id });
  const namen = () => screen.getAllByRole('button').map((knop) => knop.textContent);
  const gebruik = { doe: vi.fn() };
  const { rerender } = render(<Gebruiken gebruik={gebruik} ding={metKnoppen(3)} />);
  expect(namen()).toEqual(['Knop 1', 'Knop 2', 'Knop 3']);
  rerender(<Gebruiken gebruik={gebruik} ding={metKnoppen(5)} />);
  expect(namen()).toEqual(['Knop 1', 'Knop 2', 'Meer']);
  fireEvent.click(screen.getByRole('button', { name: 'Meer' }));
  fireEvent.click(screen.getByRole('button', { name: 'Meer' }));
  expect(namen()).toEqual(['Knop 5', 'Terug']);
  fireEvent.click(screen.getByRole('button', { name: 'Knop 5' }));
  expect(gebruik.doe).toHaveBeenCalledWith('Knop 5');
  // Een ander ding begint weer vooraan.
  rerender(<Gebruiken gebruik={gebruik} ding={metKnoppen(5, 'ander')} />);
  expect(namen()).toEqual(['Knop 1', 'Knop 2', 'Meer']);
});
