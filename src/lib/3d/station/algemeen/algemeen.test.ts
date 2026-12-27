import * as THREE from 'three';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import { bouwStationswereld, werkStationswereld } from '../bouwStationswereld';
import { laad, laadKaart, type Proefcode } from './proef/laad';

interface Verwacht {
  /** Perrons waar de kaart geen weg naartoe kent, of alleen naar een ander deel van hetzelfde perron. */
  los?: string[];
  /** Komt hier een geschatte trap? */
  geschat?: number;
  /** Zijn alle bereikbare perrons ook zonder trap te bereiken, met liften uit de bron? */
  trapvrij?: true;
}

const STATIONS: Record<Proefcode, Verwacht> = {
  UT: { trapvrij: true },
  ASD: {},
  RTD: { geschat: 7, trapvrij: true },
  GVC: { geschat: 1, trapvrij: true },
  AMF: { trapvrij: true },
  HT: { trapvrij: true },
  SHL: { trapvrij: true },
  HTN: { geschat: 1, trapvrij: true },
  CL: { geschat: 1 },
  GV: { geschat: 9 },
  DTCP: { trapvrij: true },
  SDM: { geschat: 1 },
};

/** Punten elke halve meter langs een route. */
const langs = (route: readonly Plaats[]) => route.slice(1).flatMap((b, i) => {
  const a = route[i]!;
  const delen = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
  return Array.from({ length: delen + 1 }, (_, k): Plaats => {
    const op = (as: 'x' | 'y' | 'z') => a[as] + ((b[as] - a[as]) * k) / delen;
    return { x: op('x'), y: op('y'), z: op('z') };
  });
});

describe.each(Object.entries(STATIONS) as [Proefcode, Verwacht][])('station %s uit de kaart', (code, verwacht) => {
  const { los = [], geschat = 0, trapvrij } = verwacht;
  const { station, navigatie, perrons, totSpoor } = laad(code);
  const vast = perrons.filter(({ id }) => !los.includes(id));
  const [eerste, ...rest] = vast;

  test('van elk perron naar elk ander perron en naar elke uitgang, nooit over het spoor', () => {
    for (const { plek } of perrons) expect(plek).toBeDefined();
    const uitgangen = station.plekken.filter(({ soort }) => soort === 'ingang');
    if (vast.length > 0) expect(uitgangen.length).toBeGreaterThan(0);
    for (const doel of eerste ? [...rest.map(({ plek }) => plek), ...uitgangen] : []) {
      for (const [van, naar] of [[eerste!.plek, doel], [doel, eerste!.plek]] as const) {
        const route = navigatie.route(van, naar);
        expect(route, `${van.id} naar ${naar.id}`).not.toBeNull();
        expect(Math.min(...langs(route!).map(totSpoor))).toBeGreaterThan(1.2);
      }
    }
  });

  test('naar elk perron is er vanaf de straat een weg met de trap, heen en terug, dus ook als de lift stilstaat', () => {
    const wensen = { metKaart: true, zonderLiften: true };
    const uitgangen = station.plekken.filter(({ soort }) => soort === 'ingang');
    for (const { plek } of vast) {
      expect(uitgangen.some((uitgang) => navigatie.route(uitgang, plek, wensen)), `heen naar ${plek.id}`).toBe(true);
      expect(uitgangen.some((uitgang) => navigatie.route(plek, uitgang, wensen)), `terug van ${plek.id}`).toBe(true);
    }
  });

  test('op elke wachtplek kun je echt komen', () => {
    const plekken = station.plekken.filter(({ soort, vloer }) => soort === 'wachtplek' && !los.includes(vloer!));
    // Per perron één keer helemaal erheen, en vandaar naar de rest: samen is dat ook een weg.
    const eersteVan = new Map(plekken.map((plek) => [plek.vloer, plek] as const).reverse());
    const vast = plekken.filter((plek) => {
      const bij = eersteVan.get(plek.vloer)!;
      return !navigatie.route(bij === plek ? eerste!.plek : bij, plek);
    });
    expect(vast.map(({ id }) => id)).toEqual([]);
  });

  test('op elk perron kun je inchecken: door een poortje, of bij een paal waar je echt kunt komen', () => {
    if (station.plekken.some(({ soort }) => soort === 'poortje')) return;
    const palen = station.bedienbaar.filter(({ naam }) => naam === 'Incheckpaal').map((paal) => paal.sta!());
    for (const { id, plek } of vast) {
      const eigen = palen.filter((sta) => navigatie.vloerBij(sta)?.id === id);
      expect(eigen.length, id).toBeGreaterThan(0);
      for (const sta of eigen) expect(navigatie.route(plek, sta), id).not.toBeNull();
    }
    for (const sta of palen) expect(totSpoor(sta)).toBeGreaterThan(2);
  });

  test.runIf(los.length > 0)('wat als onbereikbaar in de lijst staat, is dat ook echt', () => {
    const begin = eerste ?? perrons[0]!;
    for (const { id, plek } of perrons) if (los.includes(id) && id !== begin.id) expect(navigatie.route(begin.plek, plek), id).toBeNull();
  });

  test.runIf(trapvrij)('met de lift kom je overal zonder trap', () => {
    for (const { plek, id } of rest) expect(navigatie.route(eerste!.plek, plek, { zonderTrappen: true }), id).not.toBeNull();
  });

  test('een geschat bordes voor een liftdeur ligt nooit op het spoor en sluit aan op een vloer van de kaart', () => {
    const bordessen = station.vloeren.filter(({ id }) => id.startsWith('gang:bordes'));
    for (const { vlak, hoogte, id } of bordessen) {
      const midden = [0, 1].map((k) => vlak.reduce((som, punt) => som + punt[k as 0 | 1], 0) / vlak.length) as [number, number];
      for (const [x, z] of [...vlak, midden]) expect(totSpoor({ x, y: hoogte(x, z), z }), id).toBeGreaterThan(1.5);
    }
  });

  test('een geschatte trap staat er alleen waar de kaart er geen kent, en is als schatting te herkennen', () => {
    const trappen = station.plekken.filter((plek) => plek.geschat && plek.soort === 'trap');
    expect(new Set(trappen.map(({ id }) => id.replace(/-(boven|onder)$/, ''))).size).toBe(geschat);
  });

  test('boven een trap ligt nergens een dichte vloer', () => {
    station.groep.updateMatrixWorld(true);
    const straal = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 1.75);
    // Alleen vloer: een leuning of lamp naast de trap mag er wel hangen.
    const vloer = new THREE.Group();
    station.groep.traverse((deel) => {
      const stof = deel instanceof THREE.Mesh && !Array.isArray(deel.material) ? (deel.material as THREE.Material) : null;
      if (stof?.customProgramCacheKey().includes('vloer')) vloer.children.push(deel);
    });
    expect(vloer.children.length).toBeGreaterThan(0);
    const dicht = station.vloeren.filter(({ soort }) => soort === 'trap').flatMap(({ id, vlak: [a, b, c, d], hoogte }) =>
      [0.25, 0.4, 0.5, 0.6, 0.75].flatMap((t) => {
        const op = (k: 0 | 1) => ((a![k] + d![k]) * (1 - t) + (b![k] + c![k]) * t) / 2;
        const [x, z] = [op(0), op(1)];
        // Van ooghoogte recht omlaag: het eerste wat je raakt zijn de treden zelf.
        straal.ray.origin.set(x, hoogte(x, z) + 1.7, z);
        const raak = straal.intersectObject(vloer, true)[0];
        return raak && raak.point.y > hoogte(x, z) + 0.35 ? [`${id} op ${x.toFixed(1)} / ${z.toFixed(1)}`] : [];
      }));
    expect(dicht).toEqual([]);
  });

  test('blijft kaal al ruim binnen het tekenbudget en heeft unieke namen', () => {
    let [opdrachten, driehoeken] = [0, 0];
    station.groep.traverse((deel) => {
      if (!(deel instanceof THREE.Mesh)) return;
      opdrachten += 1;
      driehoeken += ((deel.geometry.index?.count ?? 0) / 3) * (deel instanceof THREE.InstancedMesh ? deel.count : 1);
    });
    expect(opdrachten).toBeLessThan(100);
    expect(driehoeken).toBeLessThan(300_000);
    for (const lijst of [station.vloeren, station.plekken, station.liften]) {
      const namen = lijst.map(({ id }) => id);
      expect(namen.filter((naam, i) => namen.indexOf(naam) !== i)).toEqual([]);
    }
  });
});

test("in 's-Hertogenbosch kom je van de straat zonder trap op elk perron", () => {
  const { station, navigatie, perrons } = laad('HT');
  const ingangen = station.plekken.filter(({ soort }) => soort === 'ingang');
  expect(ingangen).toHaveLength(2);
  for (const ingang of ingangen) {
    for (const { id, plek } of perrons) {
      expect(navigatie.route(ingang, plek, { zonderTrappen: true }), id).not.toBeNull();
      expect(navigatie.route(plek, ingang, { zonderTrappen: true }), id).not.toBeNull();
    }
  }
});

test('de buitenste liften van Delft Campus gaan van de loopbrug naar de straat', () => {
  const { station, navigatie } = laad('DTCP');
  expect(station.gemist?.liften).toEqual([]);
  expect(station.liften).toHaveLength(4);
  const opStraat = station.vloeren.filter(({ id }) => id.endsWith('-straat'));
  expect(opStraat).toHaveLength(2);
  const wacht = station.plekken.find(({ soort }) => soort === 'wachtplek')!;
  for (const { vlak: [a, , c], id } of opStraat) {
    const voet = { x: (a![0] + c![0]) / 2, y: 0, z: (a![1] + c![1]) / 2 };
    const naast = (t: number) => ({ ...voet, x: voet.x + (c![0] - a![0]) * t, z: voet.z + (c![1] - a![1]) * t });
    expect([-0.4, -0.2, 0, 0.2, 0.4].some((t) => navigatie.route(naast(t), wacht, { zonderTrappen: true })), id).toBe(true);
  }
});

test('looppaden van een kantoor hoog boven Utrecht horen niet bij het station', () => {
  const { station } = laad('UT');
  const hoogste = Math.max(...station.vloeren.map(({ vlak, hoogte }) => hoogte(...vlak[0]!)));
  expect(hoogste).toBeLessThan(13);
});

test('winkels in Utrecht staan op hun plek, los van elkaar, en bij elke ingang staan poortjes', () => {
  const { station } = laad('UT');
  const namen = station.winkels.map(({ naam }) => naam);
  expect(namen).toEqual(expect.arrayContaining(['AH to go', 'HEMA', 'Bruna', 'Starbucks', 'Rituals', 'Burger King']));
  // Wat verder dan een paar meter moest schuiven, heet geschat.
  expect(station.winkels.filter(({ geschat }) => !geschat).length).toBeGreaterThan(7);
  expect(station.gemist?.winkels).toContain('Lebkov');
  const soorten = station.plekken.map(({ soort }) => soort);
  for (const soort of ['poortje', 'kaartautomaat', 'bank', 'vertrekbord'] as const) expect(soorten).toContain(soort);
});

afterEach(() => void vi.useRealTimers());

test('elke winkel in Utrecht en Amersfoort is vanaf een perron te bereiken', () => {
  // Overdag, want na sluitingstijd gaat een winkel dicht en kom je er terecht niet meer in.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T13:00:00Z') });
  for (const code of ['UT', 'AMF'] as const) {
    const { station, navigatie, perrons } = laad(code);
    for (const plek of station.plekken.filter(({ soort }) => ['winkel', 'bank', 'kaartautomaat', 'vertrekbord'].includes(soort))) {
      expect(navigatie.route(perrons[0]!.plek, plek), `${code} ${plek.naam ?? plek.id}`).not.toBeNull();
    }
  }
}, 30_000);

test('het bouwen gaat in veel kleine hapjes, zodat het beeld niet stilvalt', () => {
  const { plattegrond } = laadKaart('UT');
  const werk = werkStationswereld(plattegrond, 'UT', { algemeen: true });
  let hapjes = 0;
  while (!werk.next().done) hapjes++;
  expect(hapjes).toBeGreaterThan(1000);
});

test('een station zonder weg naar buiten is er liever niet, met de reden erbij', () => {
  const { plattegrond } = laadKaart('CL');
  const redenen: string[] = [];
  const alleenTunnel = { ...plattegrond, paden: plattegrond.paden!.filter(({ punten }) => punten.some((punt) => punt[2] !== 0)) };
  const meldReden = (reden: string) => void redenen.push(reden);
  expect(bouwStationswereld(alleenTunnel, 'CL', { algemeen: true, meldReden })).toBeNull();
  expect(redenen).toHaveLength(1);
});

test('zonder de keuze voor algemeen, of met een lege kaart, blijft het gewone station staan', () => {
  const leeg = { station: { lat: 52, lng: 5 }, sporen: [], perrons: [], trappen: [], opgangen: [], kappen: [], nummers: [], paden: [] };
  expect(bouwStationswereld(leeg, 'XX')).toBeNull();
  expect(bouwStationswereld(leeg, 'XX', { algemeen: true })).toBeNull();
});
