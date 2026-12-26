import { afterEach, expect, test, vi } from 'vitest';
import { omgevingService } from './omgevingService';

afterEach(() => vi.unstubAllGlobals());

test('zonder kaartbron of zonder internet blijft de straat leeg, zonder fout', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"fout":"later"}', { status: 503 })));
  expect(await omgevingService.buitenspullen('DT')).toEqual({});
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('geen internet')));
  expect(await omgevingService.buitenspullen('DT')).toEqual({});
});
