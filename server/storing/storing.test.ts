// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { app } from '../app.ts';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
let nr = 0;
const stuur = (inhoud: unknown, origin = 'https://site.nl') => app.request('/api/storing', {
  method: 'POST', headers: { origin, 'x-forwarded-for': `10.0.0.${nr++}` },
  body: typeof inhoud === 'string' ? inhoud : JSON.stringify(inhoud),
});

test('een melding komt als één nette regel in het logboek', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  const melding = { soort: 'fout', tekst: 'x is null\nSTORING nep', sporen: ['a.js:1:2'], toestel: 'iPhone 18 Safari', wie: 'ik' };
  const antwoord = await stuur(melding);
  expect(antwoord.status).toBe(204);
  expect(log).toHaveBeenCalledTimes(1);
  const regel = log.mock.calls[0]![0] as string;
  expect(regel).not.toContain('\\n');
  expect(regel).not.toContain('wie');
  expect(regel).not.toContain('10.0.0');
  expect(regel).toMatch(/^STORING \{"soort":"fout","tekst":"x is null STORING nep"/);
});

test('onzin, te lange berichten en andere sites weigeren we', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubEnv('WEBSITE', 'https://site.nl');
  expect((await stuur({ soort: 'fout' }, 'https://ander.nl')).status).toBe(403);
  expect((await stuur('geen json')).status).toBe(400);
  expect((await stuur({ soort: 'reclame' })).status).toBe(400);
  expect((await stuur({ soort: 'fout', tekst: 'x'.repeat(3000) })).status).toBe(400);
  expect(log).not.toHaveBeenCalled();
});

test('één bezoeker kan het logboek niet volschrijven', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const keer = () => app.request('/api/storing', { method: 'POST', headers: { 'x-forwarded-for': '10.1.1.1' }, body: '{"soort":"fout"}' });
  const standen: number[] = [];
  for (let i = 0; i < 12; i++) standen.push((await keer()).status);
  expect(standen.at(-1)).toBe(429);
});
