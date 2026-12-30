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

/** Een stift die alles slikt en alleen de meegegeven handelingen echt uitvoert. */
const maakStift = (echt: Record<string, unknown>) =>
  new Proxy(echt, { get: (doel, naam: string) => doel[naam] ?? (() => {}), set: () => true }) as unknown as CanvasRenderingContext2D;

function teksten(teken: (stift: CanvasRenderingContext2D) => void): string[] {
  const fillText = vi.fn<(tekst: string) => void>();
  const stift = maakStift({ fillText });
  teken(stift);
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

test('op het perronscherm staat een klok met wijzers op de Nederlandse tijd, geen cijfers', () => {
  const rotate = vi.fn<(hoek: number) => void>();
  const stift = maakStift({ rotate });
  const teken = (nu: number) => tekenPerronscherm(stift, '2', [regel], nu);
  teken(Date.parse('2026-12-30T13:15:00Z'));
  const [uur, minuut] = rotate.mock.calls.slice(-2).map(([hoek]) => (hoek * 180) / Math.PI);
  expect(uur).toBeCloseTo(67.5);
  expect(minuut).toBeCloseTo(90);
  expect(teksten((een) => tekenPerronscherm(een, '1', [regel], Date.parse('2026-12-30T13:15:00Z')))).not.toContain('14:15');
});
