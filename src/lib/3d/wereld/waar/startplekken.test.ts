import { expect, test } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { pakUit, type IngepakteGrond } from '@/lib/wegen/inpakken';
import type { Centrumbestand } from '@/services/omgeving/centrum';
import type { Plattegrond } from '@/services/ov/types';
import delft from '@/services/omgeving/kaarten/DT.json';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import verder from '@/services/omgeving/centrum/DT.json';
import hollandsSpoor from '@/services/omgeving/kaarten/GV.json';
import centraal from '@/services/omgeving/kaarten/GVC.json';
import rotterdam from '@/services/omgeving/kaarten/RTD.json';
import { hollandsSpoorHindernissen } from '../../omgeving/bijzonder/hollandsspoor/hindernissen';
import { marktHindernissen } from '../../omgeving/bijzonder/markt/hindernissen';
import { maakHindernissen } from '../../omgeving/spullen/hindernissen';
import { zetNeer } from '../../omgeving/spullen/plaats';
import type { Buitenspullen } from '../../omgeving/spullen/typen';
import { leesKaart } from '../../omgeving/straat/kaart/leesKaart';
import { maakZoeker } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn, maakProjectie } from '../../spoor/wereld';
import { laadKaart } from '../../station/algemeen/proef/laad';
import { bouwStationsplaats, type Stationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Plaats } from '../typen';
import { keurPlek } from './keurPlek';
import { STARTPLEKKEN, startstand, zoekStartplek, type Startplek } from './startplekken';

type Kaart = ReturnType<typeof laadKaart>;
const plekkenBij = (code: string) => STARTPLEKKEN.filter(({ sta, station }) => sta && station.id === code);
const bouw = (code: string, { plattegrond, voorzieningen }: Kaart) => bouwStationsplaats({ code, naam: code, plattegrond, voorzieningen });
const uit = (bestand: { grond: unknown }) => pakUit(bestand.grond as IngepakteGrond);
const samen = (een: Grond, ander: Grond, paden: Grond['paden']): Grond =>
  ({ wegdelen: [...een.wegdelen, ...ander.wegdelen], terrein: [...een.terrein, ...ander.terrein], paden });

async function wegNaarStation({ straat, begin }: Stationsplaats, stand: Plaats): Promise<boolean> {
  let weg: boolean | null = null;
  void straat.zoekTocht(stand, begin, { metKaart: true }).then((tocht) => (weg = tocht !== null));
  const speler = maakSpeler({ ...stand, hoek: 0 });
  for (let i = 0; i < 5000 && weg === null; i++) {
    straat.ververs(speler);
    await Promise.resolve();
  }
  return weg === true;
}

/** Legt de straten rond iemand die hier net begint, en telt hoeveel beelden het duurt tot er grond onder je ligt. */
async function legStraat(station: Stationsplaats, plek: ReturnType<typeof startstand>): Promise<number> {
  const speler = maakSpeler(plek!);
  let beelden = 0;
  for (; beelden < 10_000 && !(station.straat.ligt() && station.navigatie.vloerBij(plek!)); beelden++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
  return beelden;
}

/** Staat er op deze plek een gebouw, of ertussen? Alleen het gebouw waar je naar kijkt mag. */
function zicht(plek: Startplek, { plattegrond, terrein }: { plattegrond: Plattegrond; terrein: Grond['terrein'] }): string[] {
  const naar = maakProjectie(plattegrond.station);
  const panden = terrein.filter(({ laag }) => laag === 'pand').map(({ randen }) => randen[0]!.map(([lat, lng]): Punt => naar([lat, lng])));
  const [[x, z], [kx, kz]] = [naar([...plek.sta!.plek]), naar([...plek.sta!.kijk])];
  if (panden.some((pand) => ligtIn([x, z], pand))) return ['in een gebouw'];
  const doel = panden.filter((pand) => ligtIn([kx, kz], pand));
  if (doel.length === 0 && !['plein', 'uitje'].includes(plek.soort)) return ['er staat geen gebouw waar je naar kijkt'];
  for (let deel = 0; deel < 1; deel += 0.01) {
    const punt: Punt = [x + (kx - x) * deel, z + (kz - z) * deel];
    if (doel.some((pand) => ligtIn(punt, pand))) return [];
    if (panden.some((pand) => ligtIn(punt, pand))) return ['er staat een ander gebouw voor'];
  }
  return [];
}

test('elk startpunt heeft een eigen naam, en staat bij een station dat we kennen', () => {
  expect(new Set(STARTPLEKKEN.map(({ id }) => id)).size).toBe(STARTPLEKKEN.length);
  expect(new Set(STARTPLEKKEN.map(({ naam }) => naam)).size).toBe(STARTPLEKKEN.length);
  expect(zoekStartplek('DT:Markt')?.station).toEqual({ id: 'DT', naam: 'Delft' });
  expect(zoekStartplek('weg')).toBeNull();
  expect(startstand(zoekStartplek('DT')!, { lat: 52, lng: 4 })).toBeNull();
});

const VAST = {
  DT: { bestand: delft, grond: samen(uit(delft), uit(centrum), (verder as unknown as Centrumbestand).paden) },
  GV: { bestand: hollandsSpoor, grond: uit(hollandsSpoor) },
  GVC: { bestand: centraal, grond: uit(centraal) },
  RTD: { bestand: rotterdam, grond: uit(rotterdam) },
};

/** Alles wat in de weg kan staan: bomen, bankjes, en op de Markt op donderdag ook de kramen. */
function zetSpullen({ straat }: Stationsplaats, midden: Plattegrond['station'], { wegdelen, terrein }: Grond, spullen: Buitenspullen[]) {
  const zoekGrond = maakZoeker(leesKaart([...wegdelen, ...terrein], midden));
  for (const deel of spullen) straat.zetSpullen(maakHindernissen(zetNeer(deel, midden, zoekGrond, () => true), zoekGrond));
  straat.zetSpullen([...marktHindernissen(midden, Date.parse('2026-07-02T11:00:00Z')), ...hollandsSpoorHindernissen(midden)]);
}

const MET_STRAAT = ['DT', 'GV', 'GVC'] as const;
test.each(MET_STRAAT)('bij %s sta je op straat zodra die ligt, vrij van muren en spoor', { timeout: 120_000 }, async (code) => {
  const { bestand, grond } = VAST[code];
  const kaart = bestand as unknown as Kaart;
  const { plattegrond } = kaart;
  const station = bouw(code, kaart);
  expect(station.metStraten).toBe(true);
  station.straat.leg(grond);
  const eigen = [bestand, ...(code === 'DT' ? [verder] : [])] as unknown as { spullen: Buitenspullen }[];
  zetSpullen(station, plattegrond.station, grond, eigen.map(({ spullen }) => spullen));
  const plekken = plekkenBij(code);
  expect(plekken.length).toBeGreaterThan(0);
  for (const plek of plekken) {
    const stand = startstand(plek, plattegrond.station)!;
    // Tot die tijd sta je stil: dat mag op een gewone telefoon hooguit een paar tellen duren.
    const beelden = await legStraat(station, stand);
    expect({ naam: plek.naam, vlot: beelden < 600 || beelden }).toEqual({ naam: plek.naam, vlot: true });
    for (let i = 0; i < 300; i++) station.straat.ververs(maakSpeler(stand));
    expect({ naam: plek.naam, fouten: keurPlek(station, stand) }).toEqual({ naam: plek.naam, fouten: [] });
    // De piano staat in de hal: daar mag je onder een dak beginnen.
    const inHal = station.navigatie.vloerBij(stand)?.soort === 'hal';
    const gezien = inHal ? [] : zicht(plek, { plattegrond, terrein: grond.terrein });
    expect({ naam: plek.naam, fouten: gezien }).toEqual({ naam: plek.naam, fouten: [] });
    expect(await wegNaarStation(station, stand), plek.naam).toBe(true);
  }
});

test.each(['RTD', 'ASD'] as const)('bij %s sta je op een pad, en kom je bij het station', { timeout: 60_000 }, (code) => {
  const kaart = code === 'ASD' ? laadKaart(code) : VAST[code].bestand as unknown as Kaart;
  const { plattegrond } = kaart;
  const station = bouw(code, kaart);
  expect(station.metStraten).toBe(false);
  const plekken = plekkenBij(code);
  expect(plekken.length).toBeGreaterThan(0);
  for (const plek of plekken) {
    const stand = startstand(plek, plattegrond.station)!;
    expect({ naam: plek.naam, fouten: keurPlek(station, stand) }).toEqual({ naam: plek.naam, fouten: [] });
    expect(station.navigatie.route(stand, station.begin, { metKaart: true }), plek.naam).not.toBeNull();
    if (code !== 'ASD') expect(zicht(plek, { plattegrond, terrein: VAST[code].grond.terrein }), plek.naam).toEqual([]);
  }
});

test('er is geen startpunt in een stad die hierboven niet wordt nagekeken', () => {
  const steden = new Set(STARTPLEKKEN.filter(({ sta }) => sta).map(({ station }) => station.id));
  expect([...steden].sort()).toEqual(['ASD', 'DT', 'GV', 'GVC', 'RTD']);
});
