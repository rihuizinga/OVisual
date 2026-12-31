import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Luchtlabels } from './Schoollabels';
import { highlights } from './highlights';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('een tik op het zichtbare label start alleen de gekozen vlucht', () => {
  const pen = new Proxy({ measureText: () => ({ width: 84 }) } as Record<string, unknown>, {
    get: (obj, naam: string) => obj[naam] ?? vi.fn(),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as unknown as null);
  vi.stubGlobal('Path2D', class {});
  let beeld: FrameRequestCallback = () => {};
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { beeld = fn; return 1; });
  const vliegNaar = vi.fn(), elders = vi.fn();
  const index = highlights.findIndex(p => p.naam === 'Rondvaart');
  const luchtbeeld = () => [{ index, x: .5, y: .5, afstand: 10000 }];
  const { container } = render(<div onClick={elders}><Luchtlabels wereld={{ luchtbeeld, vliegNaar }} /></div>);
  Object.defineProperties(container.querySelector('canvas')!, { clientWidth: { value: 353 }, clientHeight: { value: 606 } });
  beeld(100);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Vlieg naar Rondvaart' }));
  expect(vliegNaar).toHaveBeenCalledWith(highlights[index]!.plek);
  expect(elders).not.toHaveBeenCalled();
});
