import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Suspense, type ComponentType } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { laadLater } from './laadLater';
import { Schermvangnet } from './Schermvangnet';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const Kaart = () => <p>De kaart</p>;

async function toon(Scherm: ComponentType<object>, onTerug = vi.fn()) {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await act(async () => void render(
    <>
      <p>Mijn reis, spoor 5</p>
      <Schermvangnet onTerug={onTerug} metReis><Suspense><Scherm /></Suspense></Schermvangnet>
    </>,
  ));
  return onTerug;
}

test('zonder internet blijft de reis staan, met een terugknop, en laadt het scherm later alsnog', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  const haal = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(Kaart);
  const onTerug = await toon(laadLater(haal));

  expect(await screen.findByRole('heading', { name: 'Geen internet' })).toBeTruthy();
  expect(screen.getByText('Mijn reis, spoor 5')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Terug' }));
  expect(onTerug).toHaveBeenCalledOnce();

  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Opnieuw' })));
  expect(await screen.findByText('De kaart')).toBeTruthy();
});

test('gaat vanzelf verder als het internet terug is', async () => {
  const haal = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(Kaart);
  await toon(laadLater(haal));
  await screen.findByRole('alert');
  await act(async () => void fireEvent(window, new Event('online')));
  expect(await screen.findByText('De kaart')).toBeTruthy();
});

test('een fout in het scherm zelf krijgt een andere uitleg', async () => {
  await toon(() => {
    throw new Error('kapot');
  });
  expect((await screen.findByRole('alert')).textContent).toContain('Er ging iets mis in dit scherm.');
});

test('klaarzetten dat mislukt, staat een latere poging niet in de weg', async () => {
  const haal = vi.fn().mockRejectedValueOnce(new Error('weg')).mockResolvedValue(Kaart);
  const Scherm = laadLater(haal);
  await Scherm.alvast();
  await toon(Scherm);
  expect(await screen.findByText('De kaart')).toBeTruthy();
});
