// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { kerntijd, meetComputer, rekentijd, SOORTEN, telWachtrij, voegMetingToe, werksoort } from '../computer.ts';

const map = mkdtempSync(join(tmpdir(), 'computer-'));
afterAll(() => rmSync(map, { recursive: true, force: true }));

test('programma’s vallen onder een vaste, gewone naam', () => {
  expect(werksoort(['node', '/x/node_modules/.bin/vitest', 'run'])).toBe('controles');
  expect(werksoort(['node', '/x/node_modules/.bin/eslint', '.'])).toBe('controles');
  expect(werksoort(['/opt/pw-browsers/chrome-headless-shell', '--type=renderer'])).toBe("schermfoto's maken");
  expect(werksoort(['node', '/x/node_modules/.bin/vite', 'build'])).toBe('app bouwen');
  expect(werksoort(['node', '/x/nav-lang.mjs', 'ASD'])).toBe('looproutes doorrekenen');
  expect(werksoort(['node', 'scripts/stemmen/index.ts'])).toBe('stemmen maken');
  expect(werksoort(['bash', '-c', 'sleep 1'])).toBe('overig');
});

test('leest rekentijd, ook als de naam van een programma haakjes bevat', () => {
  expect(rekentijd('12 (a) b (c)) S 1 1 1 0 -1 0 0 0 0 0 30 12 0 0 20')).toBe(42);
  expect(kerntijd('cpu  10 0 5 80 5 0 0 0 0 0\ncpu0 1 2')).toEqual({
    totaal: 100,
    vrij: 85,
  });
});

test('telt alleen wie echt op zijn beurt wacht', () => {
  const sloten = ['1: FLOCK ADVISORY WRITE 5 fe:00:77 0 EOF', '1: -> FLOCK ADVISORY WRITE 6 fe:00:77 0 EOF'];
  expect(telWachtrij([...sloten, sloten[1]!, '2: -> FLOCK ADVISORY WRITE 7 fe:00:771 0 EOF'].join('\n'), 77)).toBe(1);
});

test('bewaart alleen echte metingen van het laatste uur', () => {
  const bestand = join(map, 'uur.json');
  voegMetingToe(bestand, ['2026-12-26T09:00:00.000Z', 9]);
  voegMetingToe(bestand, ['2026-12-26T10:30:00.000Z', 3]);
  expect(voegMetingToe(bestand, ['2026-12-26T10:31:00.000Z', 4])).toEqual([
    ['2026-12-26T10:30:00.000Z', 3],
    ['2026-12-26T10:31:00.000Z', 4],
  ]);
});

test.runIf(process.platform === 'linux')('de echte meting klopt met zichzelf en verklapt geen opdrachten', async () => {
  const meting = (await meetComputer(join(map, 'echt.json')))!;
  expect(meting.kernen).toBeGreaterThan(0);
  expect(meting.geheugen.gebruikt).toBeLessThan(meting.geheugen.totaal);
  expect(meting.schijf.gebruikt).toBeLessThanOrEqual(meting.schijf.totaal);
  expect(meting.soorten!.every(({ naam }) => SOORTEN.includes(naam))).toBe(true);
  expect(meting.soorten!.reduce((som, { deel }) => som + deel, 0)).toBeLessThan(1.2);
  expect(JSON.stringify(meting)).not.toMatch(/\/|node_modules|vitest/);
});
