// @vitest-environment node
import { expect, test } from 'vitest';
import { app } from './app.ts';

test('status meldt dat de server werkt', async () => {
  const antwoord = await app.request('/api/status');
  expect(antwoord.status).toBe(200);
  expect(await antwoord.json()).toEqual({ status: 'ok' });
});
