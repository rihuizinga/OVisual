import { expect, test, vi } from 'vitest';
import { tekenHalbord, tekenPerronscherm, type Schermregel } from './tekenVertrekscherm';

const regel: Schermregel = {
  spoor: '1',
  gepland: '2026-12-26T10:00:00Z',
  verwacht: '2026-12-26T10:00:00Z',
  bestemming: 'Proefstad',
  via: [],
  treinsoort: 'Sprinter',
};

function teksten(teken: (stift: CanvasRenderingContext2D) => void): string[] {
  const fillText = vi.fn<(tekst: string) => void>();
  const stift = { save() {}, restore() {}, fillRect() {}, fillText };
  teken(stift as unknown as CanvasRenderingContext2D);
  return fillText.mock.calls.map(([tekst]) => tekst);
}

test('een bord zonder treinen zegt altijd waarom', () => {
  for (const teken of [
    (regels: Schermregel[] | null) => teksten((stift) => tekenHalbord(stift, regels, 0)),
    (regels: Schermregel[] | null) => teksten((stift) => tekenPerronscherm(stift, '2', regels, 0)),
  ]) {
    expect(teken(null)).toContain('Vertrektijden nu niet bekend');
    expect(teken([])).toContain('Geen vertrekkende treinen');
  }
});

test('een spoor zonder trein zegt dat, een spoor met trein toont de trein', () => {
  expect(teksten((stift) => tekenPerronscherm(stift, '2', [regel], 0))).toContain('Geen vertrekkende treinen');
  const eigen = teksten((stift) => tekenPerronscherm(stift, '1', [regel], 0));
  expect(eigen).toContain('Proefstad');
  expect(eigen).not.toContain('Geen vertrekkende treinen');
});
