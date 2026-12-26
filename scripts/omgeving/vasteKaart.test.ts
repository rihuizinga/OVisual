import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import type { Voorziening } from '../../src/services/ov/types.ts';

const MAP = 'src/services/omgeving/kaarten';

test('elk bestand is klein genoeg voor onderweg en noemt zijn bron', () => {
  for (const naam of readdirSync(MAP)) {
    const inhoud = readFileSync(`${MAP}/${naam}`, 'utf8');
    expect(gzipSync(inhoud).length, naam).toBeLessThan(300_000);
    expect(JSON.parse(inhoud), naam).toMatchObject({ bron: expect.stringContaining('CC BY 4.0'), opgehaald: expect.any(String) });
  }
});

test('er staan alleen openbare kaartgegevens in: geen sleutels, adressen van mensen of tijden die verouderen', () => {
  for (const naam of readdirSync(MAP)) {
    const inhoud = readFileSync(`${MAP}/${naam}`, 'utf8');
    const kaart = JSON.parse(inhoud) as { voorzieningen: Voorziening[] };
    expect(Object.keys(kaart).sort(), naam).toEqual(['bron', 'grond', 'opgehaald', 'plattegrond', 'spullen', 'voorzieningen']);
    for (const zaak of kaart.voorzieningen) {
      expect(Object.keys(zaak).sort(), naam).toEqual(['id', 'kleur', 'naam', 'omschrijving', 'plek', 'soort', 'uren']);
      expect(zaak.uren, naam).toEqual([]);
    }
    expect(inhoud, naam).not.toMatch(/@|https?:|subscription|password|token/i);
  }
});
