import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakVlucht } from './maakVlucht';
import { useVlucht } from './useVlucht';

const HIER = { plek: { lat: 51.95, lng: 5.22 }, hoek: 1, hoogte: 300 };
vi.mock('./maakVlucht', () => ({ maakVlucht: vi.fn(() => ({ stuur() {}, zetHoogte() {}, opruimen: vi.fn(), terug: () => HIER })) }));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

const vlieg = async () => {
  const vak = { current: document.createElement('div') };
  const [delft, culemborg, bijPlek] = [{ lat: 52, lng: 4.36 }, { lat: 51.95, lng: 5.2 }, () => {}];
  const beeld = renderHook(({ begin }) => useVlucht(vak, begin, bijPlek), { initialProps: { begin: delft } });
  const valWeg = () => act(() => void vak.current.querySelector('canvas')!.dispatchEvent(new Event('webglcontextlost')));
  const wacht = () => act(async () => void await vi.advanceTimersByTimeAsync(1000));
  return { ...beeld, vak, valWeg, wacht, culemborg };
};
const laatste = () => vi.mocked(maakVlucht).mock.lastCall!;

test('valt het beeld weg, dan vlieg je vanzelf verder waar je was, met een nieuw canvas', async () => {
  const { result, vak, valWeg, wacht } = await vlieg();
  const oud = vak.current.querySelector('canvas');
  valWeg();
  expect(result.current.stand).toBe('terug');
  expect(vi.mocked(maakVlucht).mock.results[0]!.value.opruimen).toHaveBeenCalledTimes(1);
  await wacht();
  expect(result.current.stand).toBe('vliegt');
  expect(laatste()[2].terug).toEqual(HIER);
  expect(vak.current.querySelectorAll('canvas')).toHaveLength(1);
  expect(vak.current.querySelector('canvas')).not.toBe(oud);
});

test('valt het steeds weg, dan kies je zelf wanneer het opnieuw begint, nog steeds op dezelfde plek', async () => {
  const { result, valWeg, wacht } = await vlieg();
  for (let i = 0; i < 4; i++) {
    valWeg();
    if (i < 3) await wacht();
  }
  await wacht();
  expect(result.current.stand).toBe('weg');
  expect(maakVlucht).toHaveBeenCalledTimes(4);
  act(() => result.current.opnieuw());
  await wacht();
  expect(result.current.stand).toBe('vliegt');
  expect(laatste()[2].terug).toEqual(HIER);
});

test('kies je een andere plaats terwijl het beeld weg is, dan begin je daar', async () => {
  const { rerender, valWeg, wacht, culemborg } = await vlieg();
  valWeg();
  rerender({ begin: culemborg });
  await wacht();
  expect(laatste()[1]).toBe(culemborg);
  expect(laatste()[2].terug).toBeNull();
});
