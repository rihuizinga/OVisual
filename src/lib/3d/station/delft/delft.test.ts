import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import type { maakMaterialen } from '../../spoor/materialen';
import { ligtIn } from '../../spoor/wereld';
import { bouwStationswereld } from '../bouwStationswereld';
import { maakNavigatie } from '../../navigatie';
import type { Navigatie, Plaats, Vloersoort } from '../../wereld/typen';
import type { Pleksoort, UitgewerktStation } from '../typen';
import kaart from './testkaart.json';

const altijd = [1, 2, 3, 4, 5, 6, 7].map((dag) => ({ dag, van: '06:00', tot: '22:00', volgendeDag: false }));
const NAMEN = [
  'AH to go',
  'Kiosk',
  'Starbucks',
  'Smullers',
  'The Döner Company',
  'GWK Travelex',
  'Toilet',
  'Bagagekluizen',
  'Watertappunt',
];
const voorzieningen: Voorziening[] = NAMEN.map((naam) => ({
  id: naam,
  naam,
  soort: 'eten',
  plek: null,
  omschrijving: '',
  kleur: null,
  uren: altijd,
}));
const stof = () => new THREE.MeshStandardMaterial();
/** De tests hebben geen tekenvel, dus krijgt elk materiaal een effen versie. */
const spoorstof = new Proxy({}, { get: () => stof() }) as ReturnType<typeof maakMaterialen>;
let station: UitgewerktStation;

beforeAll(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T11:00:00Z') });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof, voorzieningen })!;
});
afterAll(() => {
  station.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const perronvlak = (vloer: string) => station.perrons.find(({ id }) => id === vloer)!;
const plekken = (soort: Pleksoort) => station.plekken.filter((plek) => plek.soort === soort);
const wachtplek = (perron: string) => plekken('wachtplek').find(({ vloer }) => vloer === perron)!;
const zonder = (...soorten: Vloersoort[]) =>
  maakNavigatie({ vloeren: station.vloeren.filter(({ soort }) => !soorten.includes(soort)), hindernissen: station.hindernissen });
const soortenOp = (navigatie: Navigatie, route: readonly Plaats[]) => new Set(route.map((punt) => navigatie.vloerBij(punt)?.soort));

test('van elke ingang loop je naar beide perrons, via trappen en via roltrappen', () => {
  expect(plekken('ingang')).toHaveLength(5);
  for (const weg of ['trap', 'roltrap'] as const) {
    const navigatie = zonder('lift', weg === 'trap' ? 'roltrap' : 'trap');
    for (const ingang of plekken('ingang')) {
      for (const { id } of station.perrons)
        expect(navigatie.route(ingang, wachtplek(id)), `${ingang.id} naar ${id} per ${weg}`).not.toBeNull();
    }
  }
}, 60_000);

test('zonder trappen ga je met de lift, van elke ingang naar beide perrons', () => {
  const navigatie = zonder();
  for (const ingang of plekken('ingang')) {
    for (const { id } of station.perrons) {
      const route = navigatie.route(ingang, wachtplek(id), { zonderTrappen: true });
      expect(route, `${ingang.id} naar ${id}`).not.toBeNull();
      expect(soortenOp(navigatie, route!)).toContain('lift');
    }
  }
}, 60_000);

test('zonder trappen, roltrappen en liften is er geen sluipweg naar de perrons', () => {
  const navigatie = zonder('lift', 'trap', 'roltrap');
  for (const { id } of station.perrons) expect(navigatie.route(plekken('ingang')[0]!, wachtplek(id))).toBeNull();
});

test('elke plek in het station is te bereiken', () => {
  const navigatie = zonder();
  const begin = plekken('ingang')[0]!;
  expect(station.plekken.length).toBeGreaterThan(100);
  expect(station.plekken.filter((plek) => !navigatie.route(begin, plek)).map(({ id }) => id)).toEqual([]);
}, 60_000);

test('elke vloer weet hoe je voetstap erop klinkt', () => {
  expect(station.vloeren.filter(({ laag }) => !laag).map(({ id }) => id)).toEqual([]);
});

test('elke lift stopt op straat, op de tussenverdieping en op het perron', () => {
  expect(station.liften).toHaveLength(2);
  for (const lift of station.liften) {
    expect(lift.niveaus).toEqual([0, -4.2, -9]);
    for (const [niveau, y] of lift.niveaus.entries()) {
      expect(station.vloeren.some(({ id }) => id === `lift:${lift.id}:${niveau}`)).toBe(true);
      lift.roep(niveau);
      for (let t = 0; t < 400 && !lift.open(niveau); t++) station.ververs(0.25, { x: lift.x, y: -4, z: lift.z });
      expect(lift.open(niveau), `${lift.id} op ${y}`).toBe(true);
      expect(lift.hoogte()).toBeCloseTo(y, 1);
    }
  }
});

test('de lift rijdt door voor wie wacht, ook als de speler ver weg is of voor een andere deur staat', () => {
  const [lift] = station.liften;
  const deur = plekken('lift').find(({ id }) => id === `lift-${lift!.id}-boven`)!;
  for (const speler of [{ x: 400, y: 0, z: 400 }, deur]) {
    for (const niveau of [0, 2]) {
      lift!.roep(niveau);
      let t = 0;
      for (; t < 60 && !lift!.open(niveau); t += 0.1) station.ververs(0.1, speler);
      expect(lift!.open(niveau), `niveau ${niveau}`).toBe(true);
    }
  }
});

test('opruimen laat geleende materialen van het spoor heel', () => {
  const grind = new THREE.MeshStandardMaterial({ map: new THREE.Texture() });
  const geleend = new Proxy({ grind }, { get: (doel, naam) => (naam === 'grind' ? doel.grind : stof()) });
  const weg: string[] = [];
  grind.addEventListener('dispose', () => weg.push('materiaal'));
  grind.map!.addEventListener('dispose', () => weg.push('textuur'));
  bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof: geleend as unknown as typeof spoorstof })!.opruimen();
  expect(weg).toEqual([]);
});

const ding = (naam: string) => station.bedienbaar.find((deel) => deel.naam === naam)!;
const wacht = (sec: number) => {
  for (let t = 0; t < sec; t += 0.1) station.ververs(0.1, { x: 400, y: 0, z: 400 });
};
/** Kiest een handeling zoals de speler hem ziet; geeft terug wat daarna kan. */
function kies(naam: string, handeling: string) {
  const keuze = ding(naam).handelingen().find((deel) => deel.naam === handeling);
  expect(keuze, `${naam}: ${handeling}`).toBeDefined();
  keuze!.doe();
  return ding(naam).handelingen().map((deel) => deel.naam);
}

test('je koopt een kaartje in stappen, en wie wegloopt laat een schone automaat achter', () => {
  expect(kies('Kaartautomaat', 'Kaartje kopen')).toEqual(['Enkele reis', 'Retour', 'Stoppen']);
  kies('Kaartautomaat', 'Retour');
  expect(kies('Kaartautomaat', 'Betalen met je pas')).toEqual([]);
  expect(ding('Kaartautomaat').reden!()).toBe('Je kaartje wordt gemaakt');
  wacht(3);
  expect(kies('Kaartautomaat', 'Kaartje pakken')).toEqual(['Kaartje kopen']);
  kies('Kaartautomaat', 'Kaartje kopen');
  wacht(45);
  expect(ding('Kaartautomaat').handelingen().map(({ naam }) => naam)).toEqual(['Kaartje kopen']);
});

test('kluisje en kraan onthouden hun stand, en elke incheckpaal weet of je bent ingecheckt', () => {
  expect(kies('Kluisje', 'Kluisje openen')).toEqual(['Tas erin zetten', 'Kluisje sluiten']);
  kies('Kluisje', 'Tas erin zetten');
  kies('Kluisje', 'Kluisje op slot');
  wacht(2);
  expect(kies('Kluisje', 'Kluisje openen')).toContain('Tas pakken');
  expect(kies('Watertap', 'Kraan aan')).toEqual(['Kraan uit']);
  wacht(10);
  expect(ding('Watertap').handelingen()[0]!.naam).toBe('Kraan aan');
  const palen = station.bedienbaar.filter(({ id }) => id.startsWith('incheckpaal'));
  palen[0]!.handelingen()[0]!.doe();
  expect(palen[1]!.handelingen()[0]!.naam).toBe('Uitchecken');
});

test('de liftknop roept de lift, en in de cabine kies je een verdieping', () => {
  const knop = station.bedienbaar.find(({ id }) => id === `liftknop-${station.liften[0]!.id}-2`)!;
  for (let t = 0; t < 60 && !station.liften[0]!.open(0); t++) wacht(1);
  knop.handelingen()[0]!.doe();
  expect(knop.reden!()).toBe('De lift komt eraan');
  for (let t = 0; t < 60 && !station.liften[0]!.open(2); t++) wacht(1);
  expect(knop.reden!()).toBe('De lift staat er');
  expect(ding('Knoppen in de lift').handelingen()[0]!.naam).toBe('Naar de uitgang');
});

test('de wc is een echt hokje: op slot komt er niemand in, en wie wegvliegt laat hem open achter', () => {
  const navigatie = zonder();
  const vind = (naam: string) => station.bedienbaar.find((ding) => ding.naam === naam)!;
  const [slot, wc] = [vind('Slot van de wc'), vind('Wc')];
  const [voor, binnen] = [plekken('toilet')[0]!, wc.sta!()];
  expect(navigatie.route(voor, binnen)).not.toBeNull();
  slot.handelingen()[0]!.doe();
  station.ververs(0.1, binnen);
  expect(navigatie.route(voor, binnen)).toBeNull();
  station.ververs(0.1, { x: 400, y: 0, z: 400 });
  expect(navigatie.route(voor, binnen)).not.toBeNull();
  for (const [naam, id] of [['Wc', 'spoel'], ['Wastafel', 'was'], ['Handdroger', 'droog']] as const) {
    const ding = vind(naam);
    expect(ding.handelingen().map((keuze) => keuze.id)).toEqual([id]);
    ding.handelingen()[0]!.doe();
    expect(ding.handelingen()).toEqual([]);
    expect(ding.reden!()).not.toBeNull();
    for (let t = 0; t < 7; t += 0.25) station.ververs(0.25, binnen);
    expect(ding.handelingen()).toHaveLength(1);
  }
});

test('wat je gebruikt meldt zich voor het geluid, op de plek waar het staat', () => {
  const gehoord: { wat: string; plek: Plaats; sec?: number }[] = [];
  const stop = station.bijGebeurtenis((wat, plek, sec) => gehoord.push({ wat, plek, sec }));
  // De paal in de fietsenstalling hoort bij de fietsen en meldt zich niet hier.
  const vind = (naam: string) => station.bedienbaar.find((ding) => ding.naam === naam && !ding.id.startsWith('stalling'))!;
  const klinkt = (naam: string) => {
    gehoord.length = 0;
    const ding = vind(naam);
    ding.handelingen()[0]!.doe();
    const [hier, daar] = [ding.plek(), gehoord[0]!.plek];
    expect(Math.hypot(hier.x - daar.x, hier.z - daar.z), naam).toBeLessThan(0.7);
    return gehoord.map(({ wat }) => wat);
  };
  expect(klinkt('Kaartautomaat')).toEqual(['knop']);
  expect(klinkt('Incheckpaal')).toEqual(['kaartpiep']);
  expect(klinkt('Wastafel')).toEqual(['zeep', 'kraan']);
  expect(gehoord[1]!.sec).toBeGreaterThan(0);
  gehoord.length = 0;
  const ver = { x: 400, y: 0, z: 400 };
  for (let t = 0; t < 60; t += 0.25) station.ververs(0.25, ver);
  // De liften rijden vanzelf en bellen bij elke verdieping.
  expect(gehoord.some(({ wat }) => wat === 'liftbel')).toBe(true);
  stop();
  gehoord.length = 0;
  vind('Liftknop').handelingen()[0]?.doe();
  vind('Wastafel').handelingen()[0]!.doe();
  expect(gehoord).toEqual([]);
});

test('een schoonmaker kan bij elke dweilplek komen, op elke verdieping', () => {
  const navigatie = zonder();
  const { vloerplekken } = station;
  const begin = plekken('ingang')[0]!;
  const hoogtes = new Set(vloerplekken.map(({ y }) => Math.round(y)));
  expect([...hoogtes].sort((a, b) => b - a)).toEqual([0, -4, -9]);
  expect(vloerplekken.length).toBeGreaterThan(40);
  expect(vloerplekken.length).toBeLessThan(250);
  for (const plek of vloerplekken.filter((_, i) => i % 5 === 0)) {
    expect(navigatie.vloerBij(plek), JSON.stringify(plek)).not.toBeNull();
    expect(navigatie.route(begin, plek), JSON.stringify(plek)).not.toBeNull();
  }
}, 60_000);

test('bij alles wat je kunt bedienen kun je staan en erbij, en bij elke prullenbak kun je komen', () => {
  const navigatie = zonder();
  const begin = plekken('ingang')[0]!;
  for (const { id, plek, sta, bereik } of station.bedienbaar) {
    if (!sta) continue;
    const [hier, doel] = [sta(), plek()];
    expect(Math.hypot(hier.x - doel.x, hier.z - doel.z), id).toBeLessThanOrEqual(bereik);
    expect(navigatie.route(begin, hier), id).not.toBeNull();
    // Je kijkt naar het ding: noord is hoek nul, rechtsom.
    expect(Math.sin(hier.hoek) * (doel.x - hier.x) - Math.cos(hier.hoek) * (doel.z - hier.z), id).toBeGreaterThan(0);
  }
  expect(new Set(station.bedienbaar.map(({ id }) => id)).size).toBe(station.bedienbaar.length);
  expect(station.bakken.length).toBeGreaterThan(20);
  expect(new Set(station.bakken.map(({ id }) => id)).size).toBe(station.bakken.length);
}, 60_000);

test('alles op een perron staat minstens anderhalve meter van de rand', () => {
  const meubels = station.hindernissen.filter(({ van, tot }) => van > -9.1 && van < -8.5 && tot < -5.5);
  let geteld = 0;
  for (const { vlak: rand } of station.perrons) {
    for (const { vlak } of meubels.filter((deel) => ligtIn(deel.vlak[0]!, rand))) {
      geteld++;
      for (const [x, z] of vlak) {
        for (let hoek = 0; hoek < 6.28; hoek += 0.4)
          expect(ligtIn([x + Math.cos(hoek) * 1.45, z + Math.sin(hoek) * 1.45], rand)).toBe(true);
      }
    }
  }
  expect(geteld).toBeGreaterThan(40);
});

test('plekken en zitplaatsen liggen op hun vloer', () => {
  for (const { id, x, y, z, vloer } of station.plekken) {
    const eigen = station.vloeren.find((deel) => deel.id === vloer);
    expect(eigen, `${id} op ${vloer}`).toBeDefined();
    expect(ligtIn([x, z], eigen!.vlak), id).toBe(true);
    expect(eigen!.gaten?.some((gat) => ligtIn([x, z], gat)) ?? false, id).toBe(false);
    expect(eigen!.hoogte(x, z)).toBeCloseTo(y, 1);
  }
  expect(station.zitplekken.length).toBeGreaterThan(60);
  expect(perronvlak('perron-1-2').sporen).toEqual(['1', '2']);
});

test('een winkel is alleen open op zijn eigen tijden, en zonder gegevens is er geen', () => {
  const ah = station.winkels.find(({ naam }) => naam === 'AH to go')!;
  expect(ah).toMatchObject({ geschat: true, tijdGeschat: false });
  expect(ah.open()).toBe(true);
  vi.setSystemTime(new Date('2026-12-28T23:30:00Z'));
  expect(ah.open()).toBe(false);
  expect(bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!.winkels).toEqual([]);
});

test('een station dat nog niet is uitgewerkt geeft niets terug', () => {
  expect(bouwStationswereld(kaart as unknown as Plattegrond, 'UT', { spoorstof })).toBeNull();
});
