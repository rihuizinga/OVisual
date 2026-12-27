import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { VliegenScherm } from './VliegenScherm';

vi.mock('./Vlucht', () => ({ Vlucht: () => null }));

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(632);
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Contrast en de maat van de knoppen meten we in een echte browser. */
async function verwachtToegankelijk() {
  const uitslag = await axe.run(document.body, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(uitslag.violations.map(({ id, nodes }) => `${id}: ${nodes[0]!.html}`)).toEqual([]);
}

test('de kaart, de zoeklijst en wat je koos volgen de WCAG-regels', async () => {
  // In de app staat elk scherm in het hoofddeel van de pagina.
  render(<main><VliegenScherm onTerug={vi.fn()} onBegin={vi.fn()} /></main>);
  await verwachtToegankelijk();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'delft' } });
  const lijst = within(screen.getByRole('list', { name: 'Gevonden plekken' }));
  await verwachtToegankelijk();
  fireEvent.click(lijst.getByRole('button', { name: 'Station Delft Station' }));
  expect(screen.getByRole('button', { name: 'Begin hier' })).toBeTruthy();
  await verwachtToegankelijk();
}, 30_000);
