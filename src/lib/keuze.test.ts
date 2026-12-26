import { afterEach, expect, test, vi } from 'vitest';
import { bewaarKeuze, leesKeuze } from './keuze';

afterEach(() => vi.restoreAllMocks());

test('een toestel dat niets mag bewaren geeft geen fout', () => {
  const weiger = () => {
    throw new DOMException('dicht', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(weiger);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(weiger);
  expect(() => bewaarKeuze('a', 'b')).not.toThrow();
  expect(leesKeuze('a')).toBeNull();
});
