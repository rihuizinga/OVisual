import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { laadKaart, type Proefcode } from '../../station/algemeen/proef/laad';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { keurPlek } from './keurPlek';
import stations from './startstations.json';

interface Kaart {
  plattegrond: Plattegrond;
  voorzieningen: Voorziening[];
}

function keur(code: string, { plattegrond, voorzieningen }: Kaart): string[] {
  const station = bouwStationsplaats({ code, naam: code, plattegrond, voorzieningen });
  try {
    return keurPlek(station, station.begin);
  } finally {
    station.wereld.opruimen();
  }
}

const vast = import.meta.glob<Kaart>('../../../../services/omgeving/kaarten/*.json', { import: 'default' });
const vaste = Object.entries(vast).map(([pad, haal]) => [pad.split('/').at(-1)!.replace('.json', ''), haal] as const)
  .filter(([code]) => !code.includes('-'));

test('alle stations staan op een andere plek en hebben een eigen naam', () => {
  expect(new Set(stations.map(([code]) => code)).size).toBe(stations.length);
  expect(new Set(stations.map(([, naam]) => naam)).size).toBe(stations.length);
  // Hierop rekenen het begin van de app en de plaatsen in de stad.
  expect(stations.map(([code]) => code)).toEqual(expect.arrayContaining(['DT', 'RTD', 'GV', 'GVC', 'UT', 'ASD']));
});

test.each(vaste)('op station %s sta je op de grond, vrij van muren en spoor', { timeout: 60_000 }, async (code, haal) => {
  expect(keur(code, await haal())).toEqual([]);
});

test.each(['AMF', 'ASD', 'CL', 'HT', 'HTN', 'SHL', 'UT'] satisfies Proefcode[])(
  'op station %s ook, met een uitsnede van de echte kaart', { timeout: 60_000 }, (code) => {
    expect(keur(code, laadKaart(code))).toEqual([]);
  },
);

/** Grote stations eerst: op de kaart van het hele land is niet voor elk station plek. */
const RANG = ['MEGA_STATION', 'KNOOPPUNT_INTERCITY_STATION', 'INTERCITY_STATION', 'KNOOPPUNT_SNELTREIN_STATION', 'SNELTREIN_STATION'];
const rang = (soort: string) => (RANG.indexOf(soort) + RANG.length + 1) % (RANG.length + 1);

/** Een station zonder eigen gebouw tekent zijn tegels zelf; hier hoeft daar niets van te zien te zijn. */
const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});

/** Alleen met de hand, zie `scripts/omgeving/startstations.ts`: kijkt elk station na en schrijft de lijst. */
const MAP = process.env.STARTKAARTEN;
test.runIf(MAP)('maakt de lijst van stations waar je kunt beginnen', { timeout: 3_600_000 }, () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never);
  interface NsStation { code: string; lat: number; lng: number; stationType: string; namen: { lang: string } }
  const alle = JSON.parse(readFileSync(join(MAP!, '_stations.json'), 'utf8')) as NsStation[];
  const goed = alle.filter(({ code }) => {
    const pad = join(MAP!, `${code}.json`);
    const kaart = existsSync(pad) ? (JSON.parse(readFileSync(pad, 'utf8')) as Partial<Kaart>) : {};
    let fouten = ['geen kaart'];
    try {
      if (kaart.plattegrond) fouten = keur(code, kaart as Kaart);
    } catch (fout) {
      fouten = [String(fout)];
    }
    if (fouten.length > 0) console.log(code, fouten.join(', '));
    return fouten.length === 0;
  });
  const rij = goed.sort((a, b) => Number(b.code === 'DT') - Number(a.code === 'DT') || rang(a.stationType) - rang(b.stationType)
    || a.namen.lang.localeCompare(b.namen.lang, 'nl'));
  const regels = rij.map(({ code, namen, lat, lng }) => JSON.stringify([code, namen.lang, Number(lat.toFixed(5)), Number(lng.toFixed(5))]));
  writeFileSync(new URL('./startstations.json', import.meta.url), `[\n${regels.join(',\n')}\n]\n`);
});
