import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { BREED, HOOG, opKaart, PLAATSEN, PROVINCIES, zicht } from './nederland';
import { Vliegkaart } from './Vliegkaart';

afterEach(cleanup);

test('elke plaats ligt in zijn eigen provincie en binnen het beeld', () => {
  for (const { naam, provincie, plek } of PLAATSEN) {
    const bij = PROVINCIES.find((een) => een.naam === provincie)!;
    const [px, py] = opKaart(plek);
    const [x, y, breed, hoog] = bij.kader as [number, number, number, number];
    expect(px > x && px < x + breed && py > y && py < y + hoog, naam).toBe(true);
    const dichtbij = zicht(bij);
    expect(px * dichtbij.maal + dichtbij.x, naam).toBeGreaterThan(0);
    expect(px * dichtbij.maal + dichtbij.x, naam).toBeLessThan(BREED);
    expect(py * dichtbij.maal + dichtbij.y, naam).toBeLessThan(HOOG);
  }
  expect(PROVINCIES).toHaveLength(12);
});

test('een tik op een plaats vliegt erheen', () => {
  const onKies = vi.fn();
  render(<Vliegkaart hier={null} onKies={onKies} />);
  fireEvent.click(screen.getByRole('button', { name: 'Maastricht' }));
  expect(onKies).toHaveBeenCalledWith(PLAATSEN.find(({ naam }) => naam === 'Maastricht')!.plek);
});

test('een provincie laat meer plaatsen zien, en je kunt weer terug', () => {
  render(<Vliegkaart hier={null} onKies={vi.fn()} />);
  expect(screen.queryByRole('button', { name: 'Culemborg' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Gelderland' }));
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Gelderland' }));
  const kaart = within(screen.getByRole('list', { name: 'Plaatsen op de kaart' }));
  expect(kaart.queryByRole('button', { name: 'Culemborg' })).not.toBeNull();
  expect(kaart.queryByRole('button', { name: 'Maastricht' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Heel Nederland' }));
  expect(kaart.queryByRole('button', { name: 'Maastricht' })).not.toBeNull();
});
