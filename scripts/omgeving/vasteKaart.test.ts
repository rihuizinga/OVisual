import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from 'vitest';

const MAP = 'src/services/omgeving/kaarten';

test('elk bestand is klein genoeg voor onderweg en noemt zijn bron', () => {
  for (const naam of readdirSync(MAP)) {
    const inhoud = readFileSync(`${MAP}/${naam}`, 'utf8');
    expect(gzipSync(inhoud).length, naam).toBeLessThan(300_000);
    expect(JSON.parse(inhoud), naam).toMatchObject({ bron: expect.stringContaining('CC BY 4.0'), opgehaald: expect.any(String) });
  }
});
