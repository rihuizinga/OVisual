import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from 'vitest';

const MAP = 'src/services/omgeving';
interface Bestand { bron: string; spullen: { boom: number[][] }; paden: unknown[] }
const lees = (pad: string) => readFileSync(`${MAP}/${pad}`, 'utf8');

test('elk centrum is klein, noemt beide bronnen en bevat alleen openbare kaartgegevens', () => {
  for (const naam of readdirSync(`${MAP}/centrum`)) {
    const inhoud = lees(`centrum/${naam}`);
    const { bron, spullen, paden } = JSON.parse(inhoud) as Bestand;
    expect(gzipSync(inhoud).length, naam).toBeLessThan(60_000);
    expect(bron, naam).toMatch(/CC BY 4\.0.*OpenStreetMap.*ODbL/);
    expect(spullen.boom.length, naam).toBeGreaterThan(500);
    expect(paden.length, naam).toBeGreaterThan(100);
    expect(inhoud, naam).not.toMatch(/@|https?:|subscription|password|token/i);
  }
});

test('niets van het centrum staat ook al op de kaart van het station', () => {
  for (const naam of readdirSync(`${MAP}/centrum`)) {
    const [station, centrum] = [`kaarten/${naam}`, `centrum/${naam}`].map((pad) => (JSON.parse(lees(pad)) as Bestand).spullen.boom);
    const al = new Set(station!.map((plek) => plek.join()));
    expect(centrum!.filter((plek) => al.has(plek.join())), naam).toEqual([]);
  }
});
