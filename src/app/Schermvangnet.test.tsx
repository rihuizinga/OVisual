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
  fireEvent.click(screen.getByRole('button', { name: 'Terug naar je reis' }));
  expect(onTerug).toHaveBeenCalledOnce();

  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Opnieuw proberen' })));
  expect(await screen.findByText('De kaart')).toBeTruthy();
});

test('gaat vanzelf verder als het internet terug is', async () => {
  const haal = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(Kaart);
  await toon(laadLater(haal));
  await screen.findByRole('button', { name: 'Terug naar je reis' });
  await act(async () => void fireEvent(window, new Event('online')));
  expect(await screen.findByText('De kaart')).toBeTruthy();
});

test('een fout in het scherm zelf krijgt een andere uitleg', async () => {
  await toon(() => {
    throw new Error('kapot');
  });
  expect(await screen.findByText('Er ging iets mis in dit scherm.')).toBeTruthy();
});

test('klaarzetten dat mislukt, staat een latere poging niet in de weg', async () => {
  const haal = vi.fn().mockRejectedValueOnce(new Error('weg')).mockResolvedValue(Kaart);
  const Scherm = laadLater(haal);
  await Scherm.alvast();
  await toon(Scherm);
  expect(await screen.findByText('De kaart')).toBeTruthy();
});

test('kijkt zelf of er weer verbinding is als de telefoon niets meldt', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  const bereik = vi.fn().mockRejectedValue(new TypeError('weg'));
  vi.stubGlobal('fetch', bereik);
  const haal = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(Kaart);
  await toon(laadLater(haal));
  await act(async () => void vi.advanceTimersByTime(10_000));
  expect(haal).toHaveBeenCalledOnce();
  bereik.mockImplementation(async () => new Response('<!doctype html><script type="module" src="/a.js"></script>'));
  document.head.innerHTML = '<script type="module" src="/a.js"></script>';
  await act(async () => void vi.advanceTimersByTime(10_000));
  expect(await screen.findByText('De kaart')).toBeTruthy();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
