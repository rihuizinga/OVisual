import { act, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { expect, test, vi } from 'vitest';
import { laadLater } from './laadLater';
import { Venstervangnet } from './Venstervangnet';

test('komt een venster niet binnen, dan blijft het scherm staan en lukt het later alsnog', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const haal = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(() => <p>Het venster</p>);
  const Venster = laadLater(haal);
  const onMislukt = vi.fn();
  const scherm = (poging: number) => (
    <>
      <p>De wereld</p>
      <Venstervangnet key={poging} onMislukt={onMislukt}><Suspense><Venster /></Suspense></Venstervangnet>
    </>
  );
  const { rerender } = await act(async () => render(scherm(1)));
  expect(onMislukt).toHaveBeenCalledOnce();
  expect(screen.getByText('De wereld')).toBeTruthy();

  await act(async () => rerender(scherm(2)));
  expect(await screen.findByText('Het venster')).toBeTruthy();
  expect(onMislukt).toHaveBeenCalledOnce();
});
